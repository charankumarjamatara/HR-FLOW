import fs from 'fs';
fs.writeFileSync('test.pdf', 'dummy content');
const formData = new FormData();
const blob = new Blob(['dummy content'], { type: 'application/pdf' });
formData.append('resume', blob, 'test.pdf');
formData.append('name', 'test');
formData.append('role', 'developer');
formData.append('email', 'test@test.com');

fetch('http://localhost:5000/api/hiring/screen', {
  method: 'POST',
  body: formData
}).then(res => res.json())
  .then(data => console.log(data))
  .catch(err => console.error(err));
