const Formatters = {
    // Format currency to PHP
    formatCurrency(amount, type = 'expense') {
        const formatter = new Intl.NumberFormat('en-PH', {
            style: 'currency',
            currency: 'PHP',
            minimumFractionDigits: 2
        });
        
        const formatted = formatter.format(amount);
        return type === 'expense' ? `-${formatted}` : formatted;
    },
    
    // Format date to readable format
    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    },
    
    // Get current date in YYYY-MM-DD format
    getCurrentDate() {
        return new Date().toISOString().split('T')[0];
    }
};