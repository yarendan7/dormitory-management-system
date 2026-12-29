// Shared page frame and interface parts used by every admin page.
const DMS = (() => {

    const pages = [
        ["dashboard", "Dashboard"],
        ["students", "Students"],
        ["rooms", "Room Management"],
        ["maintenance", "Maintenance"]
    ];

    const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));

    // Draws the sidebar and header. "action" is optional HTML beside the title.
    function shell(title, subtitle, content, action = "") {
        const page = document.body.dataset.page;
        const active = page.startsWith("student") ? "students" : page;

        document.getElementById("app").innerHTML = `
        <div class="layout">
          <aside class="sidebar">
            <div class="side-brand"><span class="brand-mark"></span><span>Dormitory<br>Management</span></div>
            <nav class="nav" aria-label="Main">
              ${pages.map(([id, label]) => `
                <a href="${id}.html" ${id === active ? 'class="active" aria-current="page"' : ""}>${label}</a>`).join("")}
            </nav>
            <div class="side-bottom">
              <span>Administrator</span>
              <button type="button" id="logout">Log out</button>
            </div>
          </aside>
          <main class="main">
            <header class="topbar">
              <div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</div>
              ${action}
            </header>
            ${content}
          </main>
        </div>`;

        document.getElementById("logout").addEventListener("click", () => {
            localStorage.removeItem("dms_logged");
            location.href = "../index.html";
        });
    }

    // One mark per place in the room, filled when it is taken
    function beds(occupied, capacity) {
        const total = Math.max(Number(capacity), Number(occupied));
        return `<span class="beds" role="img" aria-label="${Number(occupied)} of ${Number(capacity)} beds taken">${
            Array.from({length: total}, (_, i) =>
                `<span class="bed ${i < Number(occupied) ? "taken" : ""}"></span>`).join("")
        }</span>`;
    }

    const statusClass = status => String(status).toLowerCase().replace(" ", "-");

    function empty(title, text, action = "") {
        return `<div class="empty"><strong>${title}</strong><p>${text}</p>${action}</div>`;
    }

    function toast(message, type = "") {
        document.querySelector(".toast")?.remove();
        const box = document.createElement("div");
        box.className = `toast ${type}`;
        box.setAttribute("role", type === "error" ? "alert" : "status");
        box.textContent = message;
        document.body.append(box);
        setTimeout(() => box.remove(), 4000);
    }

    // Shows a message on the page that opens next
    function goWithMessage(url, message) {
        try { sessionStorage.setItem("dms_message", message); } catch {}
        location.href = url;
    }

    function confirmDelete(title, text) {
        return new Promise(resolve => {
            const dialog = document.createElement("dialog");
            dialog.innerHTML = `
              <h2>${title}</h2><p>${text}</p>
              <form method="dialog" class="form-buttons">
                <button class="btn secondary" value="cancel">Cancel</button>
                <button class="btn danger" value="delete">Delete</button>
              </form>`;
            document.body.append(dialog);
            dialog.addEventListener("close", () => {
                resolve(dialog.returnValue === "delete");
                dialog.remove();
            });
            dialog.showModal();
        });
    }

    try {
        const message = sessionStorage.getItem("dms_message");
        if (message) {
            sessionStorage.removeItem("dms_message");
            toast(message);
        }
    } catch {}

    return {shell, beds, statusClass, empty, toast, goWithMessage, confirmDelete, escapeHtml};
})();
