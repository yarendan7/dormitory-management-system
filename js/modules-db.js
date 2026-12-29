
const roomAPI = "../api/rooms.php";
const maintenanceAPI = "../api/maintenance.php";
const esc = DMS.escapeHtml;

function moduleLayout(title, content, subtitle = "", action = "") {
    DMS.shell(title, subtitle, content, action);
}

async function showRooms() {
    moduleLayout("Room Management", `
        <div id="roomRows"><p class="loading">Loading rooms...</p></div>
    `, "Capacity, occupancy and availability");

    const response = await fetch(roomAPI);
    const rooms = await response.json();

    const total = key => rooms.reduce((sum, room) => sum + Number(room[key]), 0);

    document.getElementById("roomRows").innerHTML = !rooms.length
        ? DMS.empty("No rooms yet", "Rooms added to the database will appear here.") : `
        <div class="toolbar">
            <span>${total("occupied")} of ${total("capacity")} beds taken</span>
        </div>
        <div class="table-wrap">
        <table>
            <thead>
                <tr>
                    <th>Room Number</th>
                    <th>Room Type</th>
                    <th>Capacity</th>
                    <th>Occupancy</th>
                    <th>Availability</th>
                </tr>
            </thead>
            <tbody>
                ${rooms.map(room => {
                    const full = Number(room.occupied) >= Number(room.capacity);
                    return `
                    <tr>
                        <td class="strong">${esc(room.room_number)}</td>
                        <td>${esc(room.room_type)}</td>
                        <td>${esc(room.capacity)}</td>
                        <td><div class="occupancy">${DMS.beds(room.occupied, room.capacity)}
                            ${esc(room.occupied)}/${esc(room.capacity)}</div></td>
                        <td class="${full ? "is-full" : ""}">${full ? "Full" : "Available"}</td>
                    </tr>`;
                }).join("")}
            </tbody>
        </table>
        </div>`;
}

async function showMaintenanceForm() {
    const response = await fetch("../api/students.php");
    const students = await response.json();

    moduleLayout("New Maintenance Request", `
        <section class="form-card">
            <form id="maintenanceForm" class="form-grid">
                <p class="form-error" id="formError" role="alert"></p>
                <label>Student
                    <select name="student_id" id="studentSelect" required>
                        <option value="">Select Student</option>
                        ${students.map(s => `
                            <option value="${esc(s.student_id)}">
                                ${esc(s.full_name)} (${esc(s.student_id)})
                            </option>`).join("")}
                    </select>
                </label>

                <label>Room Number
                    <input name="room_number" id="roomNumber" readonly>
                    <small>Filled in from the student record.</small>
                </label>

                <label>Category
                    <select name="category" required>
                        <option value="">Select Category</option>
                        <option>Plumbing</option>
                        <option>Electrical</option>
                        <option>Furniture</option>
                        <option>Cleaning</option>
                        <option>Other</option>
                    </select>
                </label>

                <label>Description
                    <textarea name="description"
                        placeholder="Describe the problem..." required></textarea>
                </label>

                <div class="form-buttons">
                    <button class="btn primary" type="submit">Submit Request</button>
                    <a class="btn secondary" href="maintenance.html">Cancel</a>
                </div>
            </form>
        </section>
    `, "Submit a Maintenance Request");

    const studentSelect = document.getElementById("studentSelect");

    studentSelect.addEventListener("change", () => {
        const student = students.find(s => s.student_id === studentSelect.value);
        document.getElementById("roomNumber").value =
            student ? student.room_number : "";
    });

    document.getElementById("maintenanceForm").addEventListener("submit", async e => {
        e.preventDefault();

        const data = Object.fromEntries(new FormData(e.target).entries());

        const result = await fetch(maintenanceAPI, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data)
        });

        const answer = await result.json();

        if (result.ok) {
            DMS.goWithMessage("maintenance.html", answer.message);
        } else {
            document.getElementById("formError").textContent =
                answer.error || "Request could not be submitted.";
        }
    });
}

async function showMaintenance() {
    moduleLayout("Maintenance Requests", `
        <div id="requestRows"><p class="loading">Loading requests...</p></div>
    `, "Reported problems and their progress", `
        <button type="button" class="btn primary" id="addRequestBtn">New Request</button>`);

    // New Request button connection
    document.getElementById("addRequestBtn")
        .addEventListener("click", () => {
            showMaintenanceForm().catch(error => {
                console.error(error);
                DMS.toast("Could not open the request form.", "error");
            });
        });

    const response = await fetch(maintenanceAPI);
    const requests = await response.json();

    const container = document.getElementById("requestRows");

    if (!requests.length) {
        container.innerHTML = DMS.empty("No maintenance requests yet",
            "Use New Request to report the first problem.");
    } else {
        container.innerHTML = `
            <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Request ID</th>
                        <th>Student ID</th>
                        <th>Room</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${requests.map(request => `
                        <tr>
                            <td class="muted">#${esc(request.id)}</td>
                            <td>${esc(request.student_id)}</td>
                            <td>${esc(request.room_number || "-")}</td>
                            <td>${esc(request.category || "-")}</td>
                            <td>${esc(request.description || "-")}</td>
                            <td><div class="status-cell ${DMS.statusClass(esc(request.status))}">
                                <select class="request-status" data-id="${esc(request.id)}"
                                    aria-label="Status of request ${esc(request.id)}">
                                    <option ${request.status === "Pending" ? "selected" : ""}>Pending</option>
                                    <option ${request.status === "In Progress" ? "selected" : ""}>In Progress</option>
                                    <option ${request.status === "Completed" ? "selected" : ""}>Completed</option>
                                </select>
                            </div></td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
            </div>`;
    }

    document.querySelectorAll(".request-status").forEach(select => {
        select.addEventListener("change", async () => {
            const result = await fetch(maintenanceAPI, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    id: select.dataset.id,
                    status: select.value
                })
            });

            if (result.ok) {
                await showMaintenance();
                DMS.toast("Status updated successfully!");
            } else {
                DMS.toast("Could not update status.", "error");
            }
        });
    });
}

const modulePage = document.body.dataset.page;

if (modulePage === "rooms") {
    showRooms().catch(error => {
        console.error(error);
        moduleLayout("Room Management", DMS.empty("Could not load rooms",
            "Check that Apache and MySQL are running, then reload the page."));
    });
}

if (modulePage === "maintenance") {
    showMaintenance().catch(error => {
        console.error(error);
        moduleLayout("Maintenance Requests", DMS.empty("Could not load maintenance requests",
            "Check that Apache and MySQL are running, then reload the page."));
    });
}
