
const API = "../api/students.php";
const esc = DMS.escapeHtml;

async function getStudents() {
    const response = await fetch(API);
    if (!response.ok) throw new Error("Could not load students");
    return await response.json();
}

function pageLayout(title, content, subtitle = "", action = "") {
    DMS.shell(title, subtitle, content, action);
}

async function showStudents() {
    pageLayout("Student Management", `
      <div class="toolbar">
        <input id="search" type="search" aria-label="Search students" placeholder="Search students...">
        <span id="studentCount"></span>
      </div>
      <div id="studentRows"><p class="loading">Loading students...</p></div>
    `, "Student records and room assignments",
    `<a class="btn primary" href="student-form.html">Add New Student</a>`);

    const list = await getStudents();

    function drawStudents(search = "") {
        const filtered = list.filter(s =>
            [s.student_id, s.full_name, s.email, s.department]
            .join(" ").toLowerCase().includes(search.toLowerCase())
        );

        document.getElementById("studentCount").textContent =
            filtered.length === 1 ? "1 student" : `${filtered.length} students`;

        document.getElementById("studentRows").innerHTML =
            filtered.length ? `
            <div class="table-wrap">
            <table>
              <thead><tr>
                <th>Student ID</th><th>Full Name</th>
                <th>Email</th><th>Department</th>
                <th>Room</th><th></th>
              </tr></thead>
              <tbody>
              ${filtered.map(s => `
                <tr>
                  <td>${esc(s.student_id)}</td>
                  <td class="strong">${esc(s.full_name)}</td>
                  <td>${esc(s.email)}</td>
                  <td>${esc(s.department)}</td>
                  <td>${s.room_number ? esc(s.room_number) : '<span class="muted">Not assigned</span>'}</td>
                  <td><div class="actions">
                    <a href="student-profile.html?id=${encodeURIComponent(s.student_id)}">View</a>
                    <a href="student-form.html?id=${encodeURIComponent(s.student_id)}">Edit</a>
                    <button type="button" data-delete="${esc(s.student_id)}">Delete</button>
                  </div></td>
                </tr>`).join("")}
              </tbody>
            </table></div>` : search
                ? DMS.empty("No students found", "Try another name, ID, email or department.")
                : DMS.empty("No students yet", "Add the first student to start assigning rooms.",
                    `<a class="link" href="student-form.html">Add New Student</a>`);

        document.querySelectorAll("[data-delete]").forEach(button => {
            button.addEventListener("click", async () => {
                const student = list.find(s => s.student_id === button.dataset.delete);
                const confirmed = await DMS.confirmDelete("Delete this student?",
                    `The record of ${esc(student.full_name)} (${esc(student.student_id)}) will be removed permanently.`);
                if (!confirmed) return;

                const response = await fetch(API, {
                    method: "DELETE",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({student_id: button.dataset.delete})
                });

                if (response.ok) {
                    await showStudents();
                    DMS.toast("Student deleted successfully");
                } else {
                    DMS.toast("Could not delete student.", "error");
                }
            });
        });
    }

    document.getElementById("search").addEventListener("input", e => drawStudents(e.target.value));
    drawStudents();
}

async function showStudentForm() {
    const id = new URLSearchParams(location.search).get("id");
    const list = await getStudents();
    const student = list.find(s => s.student_id === id);

    pageLayout(student ? "Edit Student" : "Add New Student", `
      <section class="form-card">
        <form id="studentForm" class="form-two">
          <p class="form-error wide" id="formError" role="alert"></p>
          <label>Student ID
            <input name="student_id" required value="${esc(student?.student_id)}" ${student ? "readonly" : ""}>
          </label>
          <label>Full Name
            <input name="full_name" required value="${esc(student?.full_name)}">
          </label>
          <label>Email
            <input name="email" type="email" required value="${esc(student?.email)}">
          </label>
          <label>Phone Number
            <input name="phone" value="${esc(student?.phone)}">
          </label>
          <label>Department
            <input name="department" required value="${esc(student?.department)}">
          </label>
          <label>Room Number
            <input name="room_number" value="${esc(student?.room_number)}">
            <small>Leave empty if no room is assigned yet.</small>
          </label>
          <div class="wide form-buttons">
            <button class="btn primary" type="submit">Save Student</button>
            <a class="btn secondary" href="students.html">Cancel</a>
          </div>
        </form>
      </section>
    `, student ? esc(student.full_name) : "Enter student information");

    document.getElementById("studentForm").addEventListener("submit", async e => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target).entries());

        const response = await fetch(API, {
            method: student ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
            DMS.goWithMessage("students.html", result.message);
        } else {
            document.getElementById("formError").textContent = result.error || "Something went wrong.";
        }
    });
}

async function showStudentProfile() {
    const id = new URLSearchParams(location.search).get("id");
    const list = await getStudents();
    const s = list.find(x => x.student_id === id);

    if (!s) {
        pageLayout("Student Profile", DMS.empty("Student not found",
            "The record may have been deleted.", `<a class="link" href="students.html">Back to Students</a>`));
        return;
    }

    const details = [
        ["Student ID", s.student_id],
        ["Full Name", s.full_name],
        ["Email", s.email],
        ["Phone", s.phone || "Not provided"],
        ["Department", s.department],
        ["Room", s.room_number || "Not assigned"]
    ];

    pageLayout(esc(s.full_name), `
      <dl class="profile-grid">
        ${details.map(([label, value]) => `
          <div class="profile-item"><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}
      </dl>
      <a class="link back" href="students.html">Back to Students</a>
    `, "Student Profile",
    `<a class="btn primary" href="student-form.html?id=${encodeURIComponent(s.student_id)}">Edit Student</a>`);
}

function showPageError(error) {
    console.error(error);
    pageLayout("Students", DMS.empty("Could not load students",
        "Check that Apache and MySQL are running, then reload the page."));
}

const currentPage = document.body.dataset.page;

if (currentPage === "students") showStudents().catch(showPageError);
if (currentPage === "student-form") showStudentForm().catch(showPageError);
if (currentPage === "student-profile") showStudentProfile().catch(showPageError);
