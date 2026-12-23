"use client";
import {media,shop,edge,form as payload} from "./client";
import BannerEditor from "./banner-editor";
import {promoError} from "./home-config";
import { toast } from "./feedback";
import { useState } from "react";
import { fields, defaults, home } from "./home-config";
export default function Editor({ products, settings, send, reload }) {
  const [draft, update] = useState(() => home(settings)),
    [busy, lock] = useState(false);
  function patch(k, v) {
    update((prev) => ({ ...prev, [k]: v }));
  }
  function edit(k, i, changes) {
    update((prev) => ({
      ...prev,
      [k]: prev[k].map((v, j) => (i === j ? { ...v, ...changes } : v)),
    }));
  }
  function reorder(k, i, d) {
    const list = [...draft[k]];
    list.splice(i + d, 0, list.splice(i, 1)[0]);
    patch(k, list);
  }
  function buttons(k, i) {
    return (
      <div className="options">
        {[-1, 1].map((d) => (
          <button
            type="button"
            key={d}
            disabled={!draft[k][i + d]}
            onClick={() => reorder(k, i, d)}
          >
            {d < 0 ? "↑ Move up" : "↓ Move down"}
          </button>
        ))}
        {k !== "sections" && (
          <button
            type="button"
            onClick={() => {
              if (confirm("Remove from homepage?"))
                patch(
                  k,
                  draft[k].filter((_, j) => j !== i),
                );
            }}
          >
            Remove
          </button>
        )}
      </div>
    );
  }
  async function upload(file, done) {
    if (!file) return;
    if (file.size > 4000000) return toast("Choose an image under 4 MB.", true);
    lock(true);
    try {
      const data = new FormData();
      data.set("action", "homepage-image");
      data.set("photo", file);
      const res = await shop({ method: "POST", body: data });
      const result = await res.json();
      if (!result.src) throw Error(result.error);
      done(result.src);
      toast("Image uploaded. Save to publish.");
    } catch (e) {
      toast(e.message || "Upload failed.", true);
    } finally {
      lock(false);
    }
  }
  function photo(label, src, done, reset) {
    return (
      <div className="photoField">
        {src && <img src={media(src)} alt={label} />}
        <label>
          {label}
          <input
            aria-label={label}
            type="file"
            accept="image/png,image/webp,image/jpeg"
            onChange={(e) => {
              upload(e.target.files[0], done);
              e.target.value = "";
            }}
          />
        </label>
        {src && <button type="button" onClick={()=>done("")}>Remove image</button>}
        {reset && (
          <button type="button" onClick={() => done(reset)}>
            Restore original
          </button>
        )}
      </div>
    );
  }
  function record(k, v, i) {
    return (
      <div className="entry" key={i}>
        {k === "models" &&
          photo("Model image " + (i + 1), v.src, (src) => edit(k, i, { src }))}
        {k==="models" && !products.some(p=>p.id===v.product && (draft.modelsOnly || (p.featured && !p.cover))) && <p role="status">This model cannot appear with the current product settings. Select an available product and enable Models only.</p>}
        {Object.entries(v).map(([key, val]) => {
          const change = (x) => edit(k, i, { [key]: x });
          if (key === "src") return null;
          if (key === "name") return <strong key={key}>{val}</strong>;
          if (typeof val === "boolean")
            return (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={val}
                  onChange={() => change(!val)}
                />
                {key}
              </label>
            );
          if (["product", "extra"].includes(key))
            return (
              <label key={key}>
                {key}
                <select value={val} onChange={(e) => change(+e.target.value)}>
                  {key === "extra" && k === "models" && (
                    <option value="-1">None</option>
                  )}
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            );
          if (key === "focus")
            return (
              <label key={key}>
                Zoom
                <select value={val} onChange={(e) => change(e.target.value)}>
                  {["body", "feet", "full"].map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
            );
          return (
            <label key={key}>
              {key}
              <input value={val} onChange={(e) => change(e.target.value)} />
            </label>
          );
        })}
        {buttons(k, i)}
      </div>
    );
  }
  return (
    <form className="homeEditor" onSubmit={e=>{
      e.preventDefault();
      const invalid=draft.banners.findIndex(b=>promoError(b));
      if(invalid>=0)return toast("Banner "+(invalid+1)+": "+promoError(draft.banners[invalid]),true);
      if(busy)return;
      send(e,"homepage",reload);
    }}>
      <input type="hidden" name="home" value={JSON.stringify(draft)} />
      <p>
        Upload images individually, then save the homepage. For models use
        transparent PNG or WebP. JPG is also supported. Keep each upload under 4 MB.
      </p>
      <fieldset disabled={busy}>
        <BannerEditor {...{draft,patch,edit,buttons,photo}}/>
        <details>
          <summary>Section order and visibility</summary>
          {draft.sections.map((v, i) => record("sections", v, i))}
        </details>
        <details>
          <summary>Hero images & carousel models ({draft.models.length})</summary>
          <label><input type="checkbox" checked={draft.modelsOnly} onChange={e=>patch("modelsOnly",e.target.checked)}/> Models only · ignore automatic product slides and covers</label>
          <p>Choose a product for each uploaded model. Empty images are skipped. With Models only off, use featured products without a cover.</p>
          {products.filter(p=>p.featured&&p.cover).map(p=><div className="photoField" key={p.id}><img src={media(p.cover)} alt={p.name}/><span>{p.name} · change this cover in Products → Edit</span></div>)}
          {draft.models.map((v, i) => record("models", v, i))}
          <button
            type="button"
            onClick={() =>
              patch("models", [
                ...draft.models,
                {
                  ...defaults.models[0],src:"",title:"New look",alt:"",
                  product: products.find(p=>p.featured&&!p.cover)?.id ?? products[0]?.id ?? 0,
                  extra: -1,
                },
              ])
            }
          >
            + Add model
          </button>
          <button
            type="button"
            onClick={() =>
              confirm("Restore the six original models?") &&
              patch("models", defaults.models)
            }
          >
            Restore six originals
          </button>
        </details>
        {Object.entries(fields).map(([title, group]) => (
          <details key={title}>
            <summary>{title}</summary>
            {title.startsWith("Header") &&
              photo(
                "Logo",
                draft.logo,
                (src) => patch("logo", src),
                defaults.logo,
              )}
            {title === "Campaign" &&
              photo(
                "Campaign photo",
                draft.campaign,
                (src) => patch("campaign", src),
                defaults.campaign,
              )}
            {Object.entries(group).map(([key, v]) => (
              <label key={key}>
                {key.replace(/[A-Z]/g, (c) => " " + c.toLowerCase())}
                {
                  {
                    interval: " (milliseconds, 1500–30000)",
                    speed: " (pixels/second, 10–200)",
                    fontSize: " (pixels, 24–100)",
                    destination: " (store path)",
                    socialX: " (https URL)",
                    socialInstagram: " (https URL)",
                  }[key]
                }
                <input
                  type={
                    typeof v === "number"
                      ? "number"
                      : v.startsWith("#")
                        ? "color"
                        : "text"
                  }
                  value={draft[key]}
                  onChange={(e) =>
                    patch(
                      key,
                      typeof v === "number" ? +e.target.value : e.target.value,
                    )
                  }
                />
              </label>
            ))}
            {title === "Product rows" && (
              <>
                <h3>First row</h3>
                <p>
                  Leave empty to show every product. Add selections in your
                  preferred order.
                </p>
                {draft.picks.map((v, i) => record("picks", v, i))}
                <button
                  type="button"
                  disabled={!products.length}
                  onClick={() =>
                    patch("picks", [
                      ...draft.picks,
                      {
                        product:
                          products.find(
                            (p) => !draft.picks.some((v) => v.product === p.id),
                          )?.id ?? products[0].id,
                      },
                    ])
                  }
                >
                  + Add selection
                </button>
                <h3>Second row</h3>
                {draft.pairs.map((v, i) => record("pairs", v, i))}
                <button
                  type="button"
                  disabled={products.length < 2}
                  onClick={() =>
                    patch("pairs", [
                      ...draft.pairs,
                      {
                        product: products[0].id,
                        extra: products[1].id,
                        title: "New pair",
                      },
                    ])
                  }
                >
                  + Add pair
                </button>
              </>
            )}
          </details>
        ))}
        <details>
          <summary>Benefits</summary>
          {draft.benefits.map((v, i) => record("benefits", v, i))}
          <button
            type="button"
            onClick={() =>
              patch("benefits", [
                ...draft.benefits,
                { title: "New benefit", copy: "Description" },
              ])
            }
          >
            + Add benefit
          </button>
        </details>
      </fieldset>
      <button disabled={busy} className="cta nk-save">
        {busy ? "Uploading…" : "Save homepage"}
      </button>
    </form>
  );
}
