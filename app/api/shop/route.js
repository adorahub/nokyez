import {stages,managers} from "../../operations";
import { allowed } from "../../permissions";
import { staffActions, manageStaff, staffLogin, audit } from "../../staff";
import { defaults, blocks, promotion, promoError } from "../../home-config";
import { db, catalog, session, hash } from "../../db";
import { cookies } from "next/headers";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import sharp from "sharp";
const random = () => randomBytes(32).toString("hex");
function check(ok, message = "Check the information and try again.") {
  if (!ok) throw new Error(message, { cause: "input" });
}
function str(v, max = 120) {
  check(typeof v === "string" && v.trim() && v.length <= max);
  return v.trim();
}
function number(v, max = 100000000) {
  check(
    v !== "" && v != null && Number.isSafeInteger(+v) && +v >= 0 && +v <= max,
  );
  return +v;
}
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
async function upload(file, old) {
  if (!file?.size) return old;
  check(file.size <= 5000000, "Choose an image under 5 MB.");
  let bytes;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 30000000,
    });
    if (!["jpeg", "webp", "png"].includes((await image.metadata()).format))
      throw Error();
    bytes = await image
      .rotate()
      .resize({
        width: 1800,
        height: 1800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
  } catch {
    check(false, "Upload a valid JPG, PNG or WebP image.");
  }
  const id = hash(bytes);
  await (
    await db()
  )
    .prepare("INSERT INTO @media VALUES(?,?) ON CONFLICT DO NOTHING")
    .run(id, bytes);
  return "/media/" + id;
}
export async function POST(req) {
  try {
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== req.headers.get("host"))
      return Response.json({ error: "Invalid origin" }, { status: 403 });
    check(
      +req.headers.get("content-length") < 11000000,
      "Upload smaller files.",
    );
    const f = Object.fromEntries(await req.formData());
    const d = await db(),
      actor = await session(),
      { token, email, role } = actor,
      action = f.action;
    const ok = (data = {}) => Response.json(data);
    if(action==="portrait"){
      check(role && !["bootstrap","pending"].includes(role));
      const src=await upload(f.photo);
      check(src,"Choose an image.");
      await d.prepare("INSERT INTO @portraits VALUES(?,?) ON CONFLICT(email) DO UPDATE SET src=excluded.src").run(email,src);
      return ok();
    }
    if (action === "logout") {
      await d.prepare("DELETE FROM @sessions WHERE token=?").run(token);
      (await cookies()).delete("inner_session");
      return ok();
    }
    if (staffActions.includes(action)) {
      const signOut = await manageStaff(d, actor, f);
      if (signOut) (await cookies()).delete("inner_session");
      return ok();
    }
    if (["register", "login", "staff-login"].includes(action)) {
      const key = str(f.email, 254).toLowerCase();
      const admin = action === "staff-login";
      const attemptKey = admin ? "staff:" + hash(key) : key;
      check(
        validEmail(key) || (admin && key === "admin"),
        "Enter a valid email.",
      );
      check(
        typeof f.password === "string" &&
          f.password.length >= 10 &&
          f.password.length <= 256,
        "Use 10–256 characters.",
      );
      await d.prepare("DELETE FROM @attempts WHERE expires<?").run(Date.now());
      const tries = await d
        .prepare(
          "INSERT INTO @attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=attempts.n+1 RETURNING n",
        )
        .get(attemptKey, Date.now() + 600000);
      check(tries.n <= 10, "Please try again in ten minutes.");
      let principal = key;
      if (admin) {
        principal = await staffLogin(d, key, f.password);
        await audit(d, key, "sign-in", key);
      } else {
        const row = await d
          .prepare("SELECT * FROM @accounts WHERE email=?")
          .get(key);
        const salt = row?.salt || random();
        const digest = (await promisify(scrypt)(f.password, salt, 64)).toString(
          "hex",
        );
        if (action === "register") {
          check(!row, "This email is already registered.");
          await d
            .prepare("INSERT INTO @accounts VALUES(?,?,?,?)")
            .run(key, str(f.name), salt, digest);
        } else {
          check(
            row &&
              timingSafeEqual(Buffer.from(row.digest), Buffer.from(digest)),
            "Incorrect credentials or account unavailable.",
          );
        }
      }
      await d.prepare("DELETE FROM @attempts WHERE key=?").run(attemptKey);
      await d
        .prepare("DELETE FROM @sessions WHERE expires<? OR token=?")
        .run(Date.now(), token);
      const bootstrap = principal === "admin";
      const value = (bootstrap ? "a." : "") + random();
      await d
        .prepare("INSERT INTO @sessions VALUES(?,?,?)")
        .run(
          hash(bootstrap ? value + ":" + process.env.ADMIN_PASSWORD : value),
          principal,
          Date.now() + (f.remember === "on" ? 604800000 : 86400000),
        );
      (await cookies()).set("inner_session", value, {
        httpOnly: true,
        sameSite: "lax",
        secure: origin.startsWith("https:"),
        path: "/",
        ...(f.remember === "on" ? { maxAge: 604800 } : {}),
      });
      return ok({ admin });
    }
    if (action === "order") {
      const { products, settings } = await catalog(true);
      check(/^[a-f0-9-]{36}$/.test(f.attempt));
      const request = hash(f.attempt);
      const previous = await d
        .prepare("SELECT orderid FROM @payments WHERE request=?")
        .get(request);
      if (previous) return ok({ id: previous.orderid });
      const bag = JSON.parse(f.bag);
      check(Object.keys(bag).length > 0);
      const remaining = new Map();
      const quantities=new Map();
      const lines = Object.entries(bag).map(([key, n]) => {
        const [id, size] = key.split("|");
        const p = products.find((x) => String(x.id) === id);
        check(
          p && p.sizes.includes(size) && number(n, 99) > 0,
          "Please check your bag.",
        );
        const left = (remaining.get(p) ?? p.stock) - n;
        check(left >= 0, "Not enough stock. Reduce your quantity.");
        remaining.set(p, left);
        quantities.set(p.id,p.stock-left);
        return { name: p.name, size, n, price: p.price };
      });
      const address = {};
      for (const field of [
        "email",
        "phone",
        "street",
        "billing",
        "payment",
        "delivery",
      ])
        address[field] = str(f[field], 300);
      check(
        /^\+?[0-9 ()-]+$/.test(address.phone) &&
          /^\d{7,15}$/.test(address.phone.replace(/\D/g, "")),
        "Enter a valid phone number.",
      );
      for (const field of ["first", "last", "city", "state", "postal"])
        if (f[field]) address[field] = str(f[field], 300);
      check(
        validEmail(address.email) &&
          ["standard", "express"].includes(address.delivery) &&
          ["Card", "Bank transfer", "USSD"].includes(address.payment),
      );
      const fee = settings[address.delivery];
      const total = lines.reduce((sum, l) => sum + l.price * l.n, fee);
      check(
        total === +f.total,
        "Prices changed. Reload before placing your order.",
      );
      return await d.transaction(async (tx) => {
        for (const [p, stock] of remaining) {
          const update = await tx
            .prepare(
              tx.pg
                ? "UPDATE @items SET data=jsonb_set(data::jsonb,'{stock}',to_jsonb(?::int))::text WHERE id=? AND (data::jsonb->>'stock')::int=? AND (data::jsonb->>'price')::numeric=?"
                : "UPDATE @items SET data=json_set(data,'$.stock',?) WHERE id=? AND json_extract(data,'$.stock')=? AND json_extract(data,'$.price')=?",
            )
            .run(stock, p.id, p.stock, p.price);
          check(update.changes, "Stock changed. Reload the page.");
        }
        const order = {
          demo:true,
          lines,
          address,
          total,
          fee,
          date: new Date().toISOString(),
          status: "Pending",
        };
        const { id } = await tx
          .prepare("INSERT INTO @orders(email,data) VALUES(?,?) RETURNING id")
          .get(role ? null : email || null, JSON.stringify(order));
        const costs=new Map((await tx.prepare("SELECT * FROM @unit_costs").all()).map(r=>[r.id,r.cost]));
        if([...quantities.keys()].every(k=>costs.get(k)!=null)){
          const cost=[...quantities].reduce((sum,[k,n])=>sum+n*costs.get(k),0);
          await tx.prepare("INSERT INTO @order_costs VALUES(?,?)").run(id,cost);
        }
        await tx.prepare("INSERT INTO @payments VALUES(?,?)").run(request, id);
        return ok({ id });
      });
    }
    if (action === "newsletter") {
      const address = str(f.email, 254).toLowerCase();
      check(validEmail(address) && f.consent === "on");
      await d
        .prepare("INSERT INTO @newsletter VALUES(?,?) ON CONFLICT DO NOTHING")
        .run(address, Date.now());
      return ok();
    }
    if (!allowed(role, action))
      return Response.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    if (action === "homepage-image") {
      const src = await upload(f.photo);
      check(src);
      return ok({ src });
    }
    if (action === "homepage") {
      const input = JSON.parse(str(f.home, 80000));
      function clean(value, template) {
        if (Array.isArray(template)) {
          check(Array.isArray(value) && value.length <= 40);
          return value.map((row) => clean(row, template[0]));
        }
        if (typeof template === "object")
          return Object.fromEntries(
            Object.entries(template).map(([key, def]) => [
              key,
              clean(value[key], def),
            ]),
          );
        check(typeof value === typeof template);
        if (typeof value === "string") check(value.length <= 500);
        return value;
      }
      const h = clean({banners:[],showBar:true,modelsOnly:false,...input}, {...defaults,banners:[promotion],showBar:true,modelsOnly:false});
      for(const banner of h.banners){
        const error=promoError(banner);
        check(!error,error);
      }
      check(
        h.sections.length === blocks.length &&
          blocks.every((k) => h.sections.some((s) => s.name === k)),
      );
      check(
        h.speed >= 10 &&
          h.speed <= 200 &&
          h.fontSize >= 24 &&
          h.fontSize <= 100 &&
          h.interval >= 1500 &&
          h.interval <= 30000,
        "Check the speed, size and interval ranges.",
      );
      check(
        h.ticker.trim() && h.heading.trim() && h.brand.trim(),
        "Enter headline, brand and moving text.",
      );
      check(
        /^\/(?!\/)[a-z0-9_/?#=&.-]*$/i.test(h.destination),
        "Use a store path starting with /.",
      );
      for (const url of [h.socialInstagram, h.socialX])
        check(
          !url || new URL(url).protocol === "https:",
          "Enter a full HTTPS link.",
        );
      for (const path of [h.logo, h.campaign, ...h.models.map((m) => m.src)].filter(Boolean))
        check(
          /^\/(?:innernokyes\.webp|campaign\.webp|look-[0-5]\.webp|media\/[a-f0-9]{64})$/.test(
            path,
          ),
        );
      for (const c of [h.sky, h.floor, h.background])
        check(/^#[a-f0-9]{6}$/i.test(c));
      for (const pair of [...h.models, ...h.pairs])
        check(
          pair.product !== pair.extra,
          "Choose different products for each pair.",
        );
      await d
        .prepare(
          d.pg
            ? "UPDATE @config SET data=jsonb_set(data::jsonb,'{home}',?::jsonb)::text WHERE id=1"
            : "UPDATE @config SET data=json_set(data,'$.home',json(?))",
        )
        .run(JSON.stringify(h));
      await audit(d, email, action, "Homepage");
      return ok();
    }
    if (action === "settings") {
      const data = {
        announcement: str(f.announcement, 60),
        headline: str(f.headline),
        story: str(f.story, 2000),
        standard: number(f.standard),
        express: number(f.express),
      };
      await d.prepare(d.pg
        ? "UPDATE @config SET data=(data::jsonb || ?::jsonb)::text WHERE id=1"
        : "UPDATE @config SET data=json_patch(data,?) WHERE id=1").run(JSON.stringify(data));
    } else if (action === "status") {
      check(stages.includes(f.status));
      const fields=["driver","phone","carrier","eta","weight","volume","cartons","tracking","vehicle","location","notes"];
      const shipment=Object.fromEntries(fields.map(key=>[key,f[key]?str(f[key],200):""]));
      check(["Bike","Truck"].includes(shipment.vehicle));
      for(const key of ["weight","volume","cartons"]) if(shipment[key])check(Number.isFinite(+shipment[key])&&+shipment[key]>=0&&(key!=="cartons"||Number.isSafeInteger(+shipment[key])));
      if(shipment.eta)check(/^\d{4}-\d{2}-\d{2}$/.test(shipment.eta)&&Number.isFinite(Date.parse(shipment.eta)));
      const id=number(f.id);
      const row=await d.prepare("SELECT data FROM @orders WHERE id=?").get(id);
      check(row,"Order unavailable.");
      const order=JSON.parse(row.data);
      check((f.version||"")===(order.updated||""),"Order changed. Refresh before editing.");
      order.status=f.status;
      order.shipment=shipment;
      order.updated=new Date().toISOString();
      const saved=await d.prepare("UPDATE @orders SET data=? WHERE id=? AND data=?").run(JSON.stringify(order),id,row.data);
      check(saved.changes,"Order changed. Refresh before editing.");
    } else if (action === "delete") {
      await d.transaction(async tx=>{
        await tx.prepare("DELETE FROM @unit_costs WHERE id=?").run(number(f.id));
        await tx.prepare("DELETE FROM @items WHERE id=?").run(number(f.id));
      });
    } else if (action === "product") {
      const { products } = await catalog(true);
      const old = products.find((p) => String(p.id) === f.id);
      check(old || !f.id, "Product no longer available.");
      const name = str(f.name),
        slug =
          old?.slug ||
          (name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "item") +
            "-" +
            random().slice(0, 6);
      const sizes = [
        ...new Set(
          str(f.sizes)
            .split(",")
            .map((s) => str(s, 24)),
        ),
      ];
      check(!sizes.some((s) => s.includes("|")), "Sizes cannot include |.");
      const image = await upload(f.photo, old?.image);
      check(image, "Add a product photo.");
      const cover = await upload(f.cover, f.clear ? null : old?.cover);
      const gallery = [];
      for (let i = 0; i < 3; i++) {
        gallery.push(
          await upload(
            f["angle" + i],
            f["remove" + i] ? null : old?.gallery?.[i],
          ),
        );
      }
      const original = f.original ? number(f.original) : null;
      check(
        !original || original > number(f.price),
        "Original price must exceed the selling price.",
      );
      const data = JSON.stringify({
        original,
        gallery,
        materials: f.materials?.trim() || "",
        fit: f.fit?.trim() || "",
        name,
        slug,
        url: "/products/" + slug,
        image,
        cover,
        width: 1000,
        height: 1000,
        price: number(f.price),
        stock: number(f.stock),
        sizes,
        color: str(f.color),
        category: str(f.category),
        care: str(f.care, 1000),
        description: str(f.description, 2000),
        banner: f.banner?.trim() || name,
        featured: !!f.featured,
        position: number(f.position),
      });
      await d.transaction(async tx=>{
        let id=old?.id;
        if(old){
          const saved=await tx.prepare("UPDATE @items SET data=? WHERE id=?").run(data,id);
          check(saved.changes,"Product unavailable.");
        }else id=(await tx.prepare("INSERT INTO @items(data) VALUES(?) RETURNING id").get(data)).id;
        if(managers(role)&&f.cost!==undefined){
          await tx.prepare("INSERT INTO @unit_costs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET cost=excluded.cost").run(id,f.cost?number(f.cost,2000000000):null);
        }
      });
    } else check(false);
    await audit(
      d,
      email,
      action,
      String(f.id || f.name || "Store").slice(0, 120),
    );
    return ok();
  } catch (e) {
    return Response.json(
      {
        error:
          e.cause === "input"
            ? e.message
            : "Could not save. Check your details and retry.",
      },
      { status: 400 },
    );
  }
}
