const Admin = {
    async init() {
        // Only load if user is admin
        const user = JSON.parse(localStorage.getItem('budget_user'));
        if (user?.role !== 'admin') return;
        
        await this.loadUserManagement();
    },
    
    async loadUserManagement() {
        // Fetch all users (admin only)
        try {
            const { data: users, error } = await supabase
                .from('user_roles')
                .select(`
                    user_id,
                    role,
                    auth.users!inner (
                        email,
                        created_at
                    )
                `);
            
            if (error) throw error;
            
            this.renderUserTable(users);
        } catch (error) {
            console.error('Error loading users:', error);
        }
    },
    
    renderUserTable(users) {
        // Create admin panel UI
        const adminPanel = document.createElement('div');
        adminPanel.id = 'adminPanel';
        adminPanel.innerHTML = `
            <h2>User Management</h2>
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(user => `
                        <tr>
                            <td>${user.auth.users.email}</td>
                            <td>
                                <select class="role-select" data-user-id="${user.user_id}">
                                    <option value="user" ${user.role === 'user' ? 'selected' : ''}>User</option>
                                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                                </select>
                            </td>
                            <td>${new Date(user.auth.users.created_at).toLocaleDateString()}</td>
                            <td>
                                <button class="update-role-btn" data-user-id="${user.user_id}">Update</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
        document.querySelector('.main-content').prepend(adminPanel);
    }
};