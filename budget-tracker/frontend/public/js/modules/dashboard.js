const Dashboard = {
    // Update summary cards
    async updateSummary() {
        try {
            const transactions = await API.getTransactions();
            
            const summary = transactions.reduce((acc, t) => {
                const amount = parseFloat(t.amount);
                if (t.type === 'income') {
                    acc.totalIncome += amount;
                } else {
                    acc.totalExpenses += amount;
                }
                return acc;
            }, { totalIncome: 0, totalExpenses: 0 });
            
            summary.balance = summary.totalIncome - summary.totalExpenses;
            
            // Update DOM
            document.getElementById('totalIncome').textContent = 
                Formatters.formatCurrency(summary.totalIncome, 'income');
            document.getElementById('totalExpenses').textContent = 
                Formatters.formatCurrency(summary.totalExpenses, 'expense');
            document.getElementById('balance').textContent = 
                Formatters.formatCurrency(summary.balance, 'income');
            
            return summary;
        } catch (error) {
            console.error('Failed to update summary:', error);
        }
    }
};