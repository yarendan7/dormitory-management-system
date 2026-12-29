const K={s:'dms_students',r:'dms_rooms',m:'dms_requests',login:'dms_logged'};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
if(!localStorage.getItem(K.s))put(K.s,[{id:'1001',name:'John Smith',email:'john@example.com',phone:'+1 555 0101',department:'Computer Science',room:'201'},{id:'1002',name:'Emma Brown',email:'emma@example.com',phone:'+1 555 0102',department:'Business',room:'202'}]);
if(!localStorage.getItem(K.r))put(K.r,[{number:'201',capacity:2,type:'Double',students:['1001']},{number:'202',capacity:2,type:'Double',students:['1002']},{number:'203',capacity:1,type:'Single',students:[]},{number:'204',capacity:3,type:'Triple',students:[]}]);
if(!localStorage.getItem(K.m))put(K.m,[{id:1,student:'1001',room:'201',category:'Plumbing',description:'Bathroom tap is leaking.',status:'Pending',date:new Date().toISOString().slice(0,10)}]);
const S=()=>get(K.s,[]),R=()=>get(K.r,[]),M=()=>get(K.m,[]),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=document.body.dataset.page,root=document.getElementById('app');
function shell(title,sub,content){DMS.shell(title,sub,content)}
function login(){document.getElementById('loginForm').onsubmit=e=>{e.preventDefault();if(document.getElementById('loginEmail').value.trim().toLowerCase()!=='admin@dormitory.com'){document.getElementById('loginError').textContent='Use admin@dormitory.com for this demo.';return}localStorage.setItem(K.login,'yes');location.href='pages/dashboard.html'}}
async function load(name){
  const response=await fetch(`../api/${name}.php`);
  if(!response.ok)throw new Error(`Could not load ${name}`);
  return response.json();
}
async function dashboard(){
  const sub='Overview of dormitory activities';
  shell('Dashboard',sub,'<p class="loading">Loading dashboard...</p>');
  let s,r,m;
  try{[s,r,m]=await Promise.all([load('students'),load('rooms'),load('maintenance')])}
  catch(error){
    console.error(error);
    shell('Dashboard',sub,DMS.empty('Could not load the dashboard','Check that Apache and MySQL are running, then reload the page.'));
    return;
  }
  r=r.map(x=>({number:x.room_number,type:x.room_type,capacity:Number(x.capacity),occupied:Number(x.occupied)}));
  const recent=m.slice(0,5).map(x=>({id:x.id,student:s.find(y=>y.student_id===x.student_id)?.full_name||x.student_id,room:x.room_number||'-',category:x.category,date:x.request_date,status:x.status}));
  let taken=r.reduce((n,x)=>n+x.occupied,0),places=r.reduce((n,x)=>n+x.capacity,0);
  shell('Dashboard',sub,`
    <dl class="stats">
      <div class="stat"><dt>Total Students</dt><dd>${s.length}</dd></div>
      <div class="stat"><dt>Total Rooms</dt><dd>${r.length}</dd></div>
      <div class="stat"><dt>Available Rooms</dt><dd>${r.filter(x=>x.occupied<x.capacity).length}</dd></div>
      <div class="stat"><dt>Open Requests</dt><dd>${m.filter(x=>x.status!=='Completed').length}</dd></div>
    </dl>
    <div class="dash">
      <section>
        <div class="section-head"><h2>Room occupancy</h2><span>${taken} of ${places} beds taken</span></div>
        <div class="floor">${r.map(x=>{let free=x.capacity-x.occupied;return `
          <div class="door"><strong>${esc(x.number)}</strong><small>${esc(x.type)}</small>${DMS.beds(x.occupied,x.capacity)}<em class="${free>0?'':'is-full'}">${free>0?free+' free':'Full'}</em></div>`}).join('')}
        </div>
      </section>
      <section>
        <div class="section-head"><h2>Quick Actions</h2></div>
        <div class="quick">
          <a href="students.html">Manage Students</a>
          <a href="rooms.html">View Rooms</a>
          <a href="maintenance.html">Maintenance Requests</a>
        </div>
      </section>
    </div>
    <section>
      <div class="section-head"><h2>Recent Maintenance Requests</h2></div>
      ${requestTable(recent,false)||DMS.empty('No requests','Reported problems will appear here.')}
    </section>`)}
function studentRows(list){if(!list.length)return '<div class="empty">No students found.</div>';return `<div class="table-wrap"><table><thead><tr><th>ID</th><th>Full Name</th><th>Email</th><th>Department</th><th>Room</th><th>Actions</th></tr></thead><tbody>${list.map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${esc(s.email)}</td><td>${esc(s.department)}</td><td>${esc(s.room||'Not assigned')}</td><td><div class="actions"><a class="btn secondary" href="student-profile.html?id=${encodeURIComponent(s.id)}">View</a><a class="btn secondary" href="student-form.html?id=${encodeURIComponent(s.id)}">Edit</a><button class="btn danger del" data-id="${esc(s.id)}">Delete</button></div></td></tr>`).join('')}</tbody></table></div>`}
function bindDeletes(){document.querySelectorAll('.del').forEach(b=>b.onclick=()=>{if(!confirm('Delete this student record?'))return;put(K.s,S().filter(x=>x.id!==b.dataset.id));put(K.r,R().map(r=>({...r,students:r.students.filter(id=>id!==b.dataset.id)})));studentsPage()})}
function studentsPage(){shell('Student Management','Manage student information and records',`<section class="panel"><div class="panel-head"><h2>Student List</h2><a class="btn primary" href="student-form.html">+ Add New Student</a></div><div class="toolbar"><input id="search" placeholder="Search by name, ID, email or department..."></div><div id="rows">${studentRows(S())}</div></section>`,'students');document.getElementById('search').oninput=e=>{let q=e.target.value.toLowerCase();document.getElementById('rows').innerHTML=studentRows(S().filter(s=>Object.values(s).join(' ').toLowerCase().includes(q)));bindDeletes()};bindDeletes()}
function studentForm(){let id=new URLSearchParams(location.search).get('id'),old=S().find(x=>x.id===id);let options=R().map(r=>`<option value="${esc(r.number)}" ${old?.room===r.number?'selected':''}>${esc(r.number)} (${r.students.length}/${r.capacity})</option>`).join('');shell(old?'Edit Student':'Add New Student','Enter student information',`<section class="form-card"><form id="studentForm" class="form-two"><label>Student ID<input name="id" required ${old?'readonly':''} value="${esc(old?.id||'')}" placeholder="1003"></label><label>Full Name<input name="name" required value="${esc(old?.name||'')}"></label><label>Email<input name="email" type="email" required value="${esc(old?.email||'')}"></label><label>Phone Number<input name="phone" value="${esc(old?.phone||'')}"></label><label>Department<input name="department" required value="${esc(old?.department||'')}"></label><label>Room Number<select name="room"><option value="">Not assigned</option>${options}</select></label><div class="wide form-buttons"><button class="btn primary">Save Student</button><a class="btn secondary" href="students.html">Cancel</a></div></form></section>`,'students');document.getElementById('studentForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target).entries()),list=S();if(!old&&list.some(x=>x.id===d.id)){alert('Student ID already exists.');return}let target=R().find(x=>x.number===d.room);if(d.room&&(!target||(!old||old.room!==d.room)&&target.students.length>=target.capacity)){alert('Selected room is full or unavailable.');return}put(K.s,old?list.map(x=>x.id===d.id?d:x):[...list,d]);let rr=R().map(r=>({...r,students:r.students.filter(x=>x!==d.id)}));if(d.room)rr=rr.map(r=>r.number===d.room?({...r,students:[...r.students,d.id]}):r);put(K.r,rr);location.href='students.html'}}
function profile(){let id=new URLSearchParams(location.search).get('id')||S()[0]?.id,s=S().find(x=>x.id===id);shell('Student Profile','Student record details',!s?'<div class="panel empty">Student not found. <a href="students.html">Back</a></div>':`<section class="panel"><div class="panel-head"><h2>${esc(s.name)}</h2><a class="btn primary" href="student-form.html?id=${encodeURIComponent(s.id)}">Edit Student</a></div><div class="profile-grid">${[['Student ID',s.id],['Full Name',s.name],['Email',s.email],['Phone',s.phone||'Not provided'],['Department',s.department],['Room',s.room||'Not assigned']].map(([a,b])=>`<div class="profile-item"><small>${a}</small><strong>${esc(b)}</strong></div>`).join('')}</div><br><a class="btn secondary" href="students.html">Back to Student List</a></section>`,'students')}
function roomsPage(){shell('Room Management','View room capacity and student assignments',`<section class="panel"><h2>Room List</h2><br><div class="table-wrap"><table><thead><tr><th>Room</th><th>Type</th><th>Capacity</th><th>Occupancy</th><th>Status</th><th>Students</th></tr></thead><tbody>${R().map(r=>`<tr><td>${esc(r.number)}</td><td>${esc(r.type)}</td><td>${r.capacity}</td><td>${r.students.length}/${r.capacity}</td><td><span class="badge ${r.students.length>=r.capacity?'occupied':'available'}">${r.students.length>=r.capacity?'Full':'Available'}</span></td><td>${r.students.map(id=>esc(S().find(s=>s.id===id)?.name||id)).join(', ')||'—'}</td></tr>`).join('')}</tbody></table></div></section><div class="notice">Assign rooms from the Add/Edit Student form. Room capacity is checked before saving.</div>`,'rooms')}
function requestTable(list,editable){if(!list.length)return '';return `<div class="table-wrap"><table><thead><tr><th>ID</th><th>Student</th><th>Room</th><th>Category</th><th>Date</th><th>Status</th>${editable?'<th>Update</th>':''}</tr></thead><tbody>${list.map(x=>`<tr><td>#${x.id}</td><td>${esc(S().find(s=>s.id===x.student)?.name||x.student)}</td><td>${esc(x.room)}</td><td>${esc(x.category)}</td><td>${esc(x.date)}</td><td><span class="badge ${x.status.toLowerCase().replace(' ','-')}">${esc(x.status)}</span></td>${editable?`<td><select class="status" data-id="${x.id}"><option ${x.status==='Pending'?'selected':''}>Pending</option><option ${x.status==='In Progress'?'selected':''}>In Progress</option><option ${x.status==='Completed'?'selected':''}>Completed</option></select></td>`:''}</tr>`).join('')}</tbody></table></div>`}
function maintenance(){shell('Maintenance Requests','Review requests submitted by students',`<section class="panel"><h2>All Requests</h2><br>${requestTable(M().slice().reverse(),true)||'<div class="empty">No maintenance requests yet.</div>'}</section>`,'maintenance');document.querySelectorAll('.status').forEach(x=>x.onchange=()=>{let id=Number(x.dataset.id);put(K.m,M().map(r=>r.id===id?{...r,status:x.value}:r));maintenance()})}
if(page==='login')login();else if(localStorage.getItem(K.login)!=='yes')location.href='../index.html';else if(page==='dashboard')dashboard();else if(page==='students')studentsPage();else if(page==='student-form')studentForm();else if(page==='student-profile')profile();else if(page==='rooms')roomsPage();else if(page==='maintenance')maintenance();
