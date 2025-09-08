import axios from 'axios';

const API = 'http://localhost:4000';

async function main() {
    const { data: users } = await axios.get(`${API}/users`);
    const { data: employees } = await axios.get(`${API}/employees`);

    const userByEmail = new Map(users.map(u => [u.email?.toLowerCase(), u]));

    let linked = 0;
    for (const emp of employees) {
        const email = (emp.email || '').toLowerCase();
        if (!email) continue;
        if (!emp.userId) {
            const u = userByEmail.get(email);
            if (u) {
                await axios.patch(`${API}/employees/${emp.id}`, { userId: u.id, name: emp.name || u.name, email: email });
                linked++;
            }
        }
    }
    console.log(`Backfill complete. Linked ${linked} employees to users by email.`);
    // OPTIONAL: copy bio from user -> employee.bio if employee.bio is empty
    let biosCopied = 0;
    for (const emp of employees) {
        const email = (emp.email || '').toLowerCase();
        const u = userByEmail.get(email);
        if (u && (emp.bio == null || emp.bio === '') && u.bio) {
            await axios.patch(`${API}/employees/${emp.id}`, { bio: u.bio });
            biosCopied++;
        }
    }
    console.log(`Copied ${biosCopied} bios from users -> employees (where employee.bio was empty).`);

}

main().catch(e => {
    console.error('Backfill failed:', e.message || e);
    process.exit(1);
});
