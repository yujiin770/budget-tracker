const Charts = {
    expenseChart: null,
    trendChart: null,
    
    // Update all charts
    update(transactions, categories) {
        this.updateExpenseChart(transactions, categories);
        this.updateTrendChart(transactions);
    },
    
    // Expense breakdown pie chart
    updateExpenseChart(transactions, categories) {
        const ctx = document.getElementById('expenseChart')?.getContext('2d');
        if (!ctx) return;
        
        // Filter expenses and group by category
        const expenses = transactions.filter(t => t.type === 'expense');
        const categoryTotals = {};
        
        expenses.forEach(t => {
            const catId = t.category_id;
            const category = categories.find(c => c.id === catId) || { name: 'Other' };
            
            if (!categoryTotals[catId]) {
                categoryTotals[catId] = {
                    total: 0,
                    name: category.name
                };
            }
            categoryTotals[catId].total += parseFloat(t.amount);
        });
        
        const data = {
            labels: Object.values(categoryTotals).map(c => c.name),
            datasets: [{
                data: Object.values(categoryTotals).map(c => c.total),
                backgroundColor: [
                    '#4361ee', '#06d6a0', '#ef476f', '#ffd166', 
                    '#8338ec', '#fb5607', '#3a86ff', '#ff006e'
                ],
                borderWidth: 0
            }]
        };
        
        // Destroy existing chart
        if (this.expenseChart) {
            this.expenseChart.destroy();
        }
        
        // Create new chart
        this.expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            boxWidth: 12,
                            padding: 15
                        }
                    }
                },
                cutout: '60%'
            }
        });
    },
    
    // Income vs Expenses trend chart
    updateTrendChart(transactions) {
        const ctx = document.getElementById('trendChart')?.getContext('2d');
        if (!ctx) return;
        
        // Get last 7 days
        const last7Days = [];
        const incomeData = [];
        const expenseData = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            last7Days.push(dateStr);
            
            // Calculate daily totals
            const dayTransactions = transactions.filter(t => 
                t.transaction_date === dateStr
            );
            
            const dayIncome = dayTransactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
                
            const dayExpense = dayTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
            
            incomeData.push(dayIncome);
            expenseData.push(dayExpense);
        }
        
        const data = {
            labels: last7Days.map(d => {
                const [year, month, day] = d.split('-');
                return `${month}/${day}`;
            }),
            datasets: [
                {
                    label: 'Income',
                    data: incomeData,
                    borderColor: '#06d6a0',
                    backgroundColor: 'rgba(6, 214, 160, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'Expenses',
                    data: expenseData,
                    borderColor: '#ef476f',
                    backgroundColor: 'rgba(239, 71, 111, 0.1)',
                    tension: 0.4,
                    fill: true
                }
            ]
        };
        
        // Destroy existing chart
        if (this.trendChart) {
            this.trendChart.destroy();
        }
        
        // Create new chart
        this.trendChart = new Chart(ctx, {
            type: 'line',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '₱' + value;
                            }
                        }
                    }
                }
            }
        });
    }
};