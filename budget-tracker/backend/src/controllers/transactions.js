const supabase = require('../config/supabase');

// Helper function to get current balance
async function getCurrentBalance(userId) {
    const { data: transactions, error } = await supabase
        .from('transactions')
        .select('amount, type')
        .eq('user_id', userId);
    
    if (error) throw error;
    
    let balance = 0;
    transactions.forEach(t => {
        if (t.type === 'income') {
            balance += parseFloat(t.amount);
        } else {
            balance -= parseFloat(t.amount);
        }
    });
    
    return balance;
}

// Get all transactions for the authenticated user
const getAllTransactions = async (req, res) => {
    try {
        const userId = req.user?.id;
        
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        
        console.log('Fetching transactions for user:', userId);
        
        const { data, error } = await supabase
            .from('transactions')
            .select(`
                *,
                categories (
                    name,
                    icon,
                    color
                )
            `)
            .eq('user_id', userId)
            .order('transaction_date', { ascending: false });

        if (error) {
            console.error('Supabase error:', error);
            throw error;
        }
        
        console.log(`Found ${data?.length || 0} transactions`);
        res.json(data);
    } catch (error) {
        console.error('Error in getAllTransactions:', error);
        res.status(500).json({ 
            error: error.message,
            details: error.details || null,
            hint: error.hint || null
        });
    }
};

// Create new transaction for authenticated user with balance validation
const createTransaction = async (req, res) => {
    try {
        const userId = req.user?.id;
        
        if (!userId) {
            console.error('❌ No user ID in request');
            return res.status(401).json({ 
                error: 'User not authenticated',
                details: 'Please login again'
            });
        }
        
        console.log('✅ Creating transaction for user:', userId);
        console.log('📦 Transaction data:', req.body);
        
        const { amount, category_id, description, transaction_date, type } = req.body;
        
        // Validation
        if (!amount || !category_id || !transaction_date || !type) {
            console.log('Missing fields:', { amount, category_id, transaction_date, type });
            return res.status(400).json({ 
                error: 'Missing required fields',
                received: { amount, category_id, transaction_date, type }
            });
        }
        
        const parsedAmount = parseFloat(amount);
        
        // Check if this is an expense
        if (type === 'expense') {
            // Get current balance
            const currentBalance = await getCurrentBalance(userId);
            console.log(`Current balance: ₱${currentBalance}, Expense amount: ₱${parsedAmount}`);
            
            // Validate if user has enough balance
            if (currentBalance < parsedAmount) {
                console.log(`❌ Insufficient balance: ${currentBalance} < ${parsedAmount}`);
                return res.status(400).json({ 
                    error: 'Insufficient balance',
                    message: `You don't have enough balance. Current balance: ₱${currentBalance.toFixed(2)}`,
                    currentBalance: currentBalance,
                    requiredAmount: parsedAmount,
                    shortfall: (parsedAmount - currentBalance).toFixed(2)
                });
            }
        }

        const transactionData = {
            amount: parsedAmount,
            category_id: parseInt(category_id),
            description: description || '',
            transaction_date,
            type,
            user_id: userId
        };
        
        console.log('📤 Inserting transaction:', transactionData);

        const { data, error } = await supabase
            .from('transactions')
            .insert([transactionData])
            .select();

        if (error) {
            console.error('❌ Supabase insert error:', error);
            throw error;
        }
        
        console.log('✅ Transaction created:', data[0]);
        
        // Return the new balance
        const newBalance = await getCurrentBalance(userId);
        res.status(201).json({
            transaction: data[0],
            newBalance: newBalance,
            message: 'Transaction added successfully'
        });
    } catch (error) {
        console.error('❌ Error in createTransaction:', error);
        res.status(500).json({ 
            error: error.message,
            details: error.details || null,
            hint: error.hint || null,
            code: error.code || null
        });
    }
};

// Update transaction
const updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        
        // First, get the original transaction to check if updating from expense to income
        const { data: originalTransaction, error: fetchError } = await supabase
            .from('transactions')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        
        if (fetchError || !originalTransaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        
        const updates = req.body;
        const newType = updates.type || originalTransaction.type;
        const newAmount = updates.amount !== undefined ? parseFloat(updates.amount) : parseFloat(originalTransaction.amount);
        
        // If updating to expense, check balance
        if (newType === 'expense') {
            // Calculate current balance excluding the original transaction
            const { data: allTransactions, error: balanceError } = await supabase
                .from('transactions')
                .select('amount, type')
                .eq('user_id', userId);
            
            if (balanceError) throw balanceError;
            
            let balance = 0;
            allTransactions.forEach(t => {
                if (t.id !== parseInt(id)) { // Exclude current transaction
                    if (t.type === 'income') {
                        balance += parseFloat(t.amount);
                    } else {
                        balance -= parseFloat(t.amount);
                    }
                }
            });
            
            // Check if updating to expense would cause negative balance
            if (balance < newAmount) {
                return res.status(400).json({ 
                    error: 'Insufficient balance',
                    message: `Cannot update to expense. Current balance (excluding this transaction): ₱${balance.toFixed(2)}`,
                    currentBalance: balance,
                    requiredAmount: newAmount,
                    shortfall: (newAmount - balance).toFixed(2)
                });
            }
        }
        
        console.log(`Updating transaction ${id} for user ${userId}`);

        const { data, error } = await supabase
            .from('transactions')
            .update(updates)
            .eq('id', id)
            .eq('user_id', userId)
            .select();

        if (error) {
            console.error('Supabase error:', error);
            throw error;
        }
        
        if (!data || data.length === 0) {
            return res.status(404).json({ error: 'Transaction not found or unauthorized' });
        }
        
        // Get updated balance
        const newBalance = await getCurrentBalance(userId);
        
        res.json({
            transaction: data[0],
            newBalance: newBalance
        });
    } catch (error) {
        console.error('Error in updateTransaction:', error);
        res.status(500).json({ error: error.message });
    }
};

// Delete transaction
const deleteTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        
        console.log(`Deleting transaction ${id} for user ${userId}`);

        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', id)
            .eq('user_id', userId);

        if (error) {
            console.error('Supabase error:', error);
            throw error;
        }
        
        const newBalance = await getCurrentBalance(userId);
        res.json({ 
            message: 'Transaction deleted successfully',
            newBalance: newBalance
        });
    } catch (error) {
        console.error('Error in deleteTransaction:', error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getAllTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction
};