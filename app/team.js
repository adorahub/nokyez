"use client";
import { roles } from "./permissions";
function Secrets({ temporary = false }) {
  return (
    <>
      <label>
        {temporary ? "Temporary password" : "New password"}
        <input
          type="password"
          required
          minLength={12}
          maxLength={256}
          name="password"
          autoComplete="new-password"
          placeholder="At least 12 characters"
        />
      </label>
      <label>
        Confirm password
        <input
          type="password"
          required
          minLength={12}
          maxLength={256}
          name="confirmation"
          autoComplete="new-password"
        />
      </label>
    </>
  );
}
function Role({ value = "inventory" }) {
  return (
    <label>
      Role
      <select name="role" defaultValue={value}>
        {Object.entries(roles).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
export default function Team({ email, role, members, events, send }) {
  const setup = role === "bootstrap";
  const save = (action, target) => (e) => {
    e.preventDefault();
    if (
      ["remove-staff", "suspend", "reset-password"].includes(action) &&
      !confirm("This will sign out " + target + ". Continue?")
    )
      return;
    send(e, action, () =>
      location.assign(
        ["change-password", "setup-owner"].includes(action)
          ? "/admin"
          : "/admin?team=1",
      ),
    );
  };
  const personal = (
    <form onSubmit={save(setup ? "setup-owner" : "change-password")}>
      <h2>{setup ? "Set up your owner account" : "Change password"}</h2>
      {setup ? (
        <>
          <p>
            Enter your current admin password and choose a private owner login.
            This disables the original admin login. Save your new credentials
            before continuing.
          </p>
          <label>
            Owner email
            <input name="email" type="email" autoComplete="username" required />
          </label>
        </>
      ) : (
        <p>
          {email} ·{" "}
          {role === "pending"
            ? "Replace your temporary password to continue."
            : "You’ll sign in again after saving."}
        </p>
      )}
      <label>
        Current password
        <input
          name="current"
          type="password"
          required
          autoComplete="current-password"
        />
      </label>
      <Secrets />
      <button className="cta">
        {setup ? "Create owner account" : "Change password"}
      </button>
    </form>
  );
  return (
    <div className="team">
      {role === "owner" ? (
        <>
          <h2>Administrators</h2>
          <p>Owner · {email}</p>
          <details>
            <summary>Add administrator</summary>
            <form onSubmit={save("create-staff")}>
              <label>
                Staff email
                <input name="email" type="email" required autoComplete="off" />
              </label>
              <Role />
              <p>
                Admins manage the whole store. Inventory managers edit products,
                order managers handle deliveries, and content managers edit the
                homepage. Only you can manage staff.
              </p>
              <Secrets temporary />
              <p>
                Share this temporary password privately. Staff must replace it
                on first sign-in. No email is sent.
              </p>
              <button className="cta">Create administrator</button>
            </form>
          </details>
          {members.map((m) => {
            const target = <input type="hidden" name="email" value={m.email} />;
            return (
              <details key={m.email}>
                <summary>
                  {m.email} · {roles[m.role]} ·{" "}
                  {m.disabled
                    ? "Suspended"
                    : m.must_change
                      ? "Password change required"
                      : "Active"}
                </summary>
                <form onSubmit={save("set-role")}>
                  {target}
                  <Role value={m.role} />
                  <button className="cta">Save role</button>
                </form>
                <details>
                  <summary>Reset password</summary>
                  <form onSubmit={save("reset-password", m.email)}>
                    {target}
                    <Secrets temporary />
                    <button className="cta">Reset password</button>
                  </form>
                </details>
                <div className="options">
                  {[m.disabled ? "restore" : "suspend", "remove-staff"].map(
                    (action) => (
                      <form key={action} onSubmit={save(action, m.email)}>
                        {target}
                        <button>
                          {action === "remove-staff"
                            ? "Remove admin"
                            : m.disabled
                              ? "Restore access"
                              : "Suspend"}
                        </button>
                      </form>
                    ),
                  )}
                </div>
              </details>
            );
          })}
          <details>
            <summary>Change my password</summary>
            {personal}
          </details>
          <details>
            <summary>Recent activity</summary>
            {events.map((event, i) => (
              <p key={i}>
                {event.created.slice(0, 16).replace("T", " ")} UTC ·{" "}
                {event.actor} · {event.action} · {event.target}
              </p>
            ))}
          </details>
        </>
      ) : (
        personal
      )}
    </div>
  );
}
