const supabase = require('../config/supabase');

// Get all transactions
const getAllTransactions = async (req, res) => {
  try {
    console.log('Fetching all transactions...'); // Add log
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
      .order('transaction_date', { ascending: false });

    if (error) {
      console.error('Supabase error in getAllTransactions:', error);
      throw error;
    }
    console.log(`Found ${data?.length || 0} transactions`); // Add log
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

// Create new transaction
const createTransaction = async (req, res) => {
  try {
    console.log('Creating transaction with data:', req.body); // LOG THE INCOMING DATA
    
    const { amount, category_id, description, transaction_date, type } = req.body;
    
    // Validation
    if (!amount || !category_id || !transaction_date || !type) {
      console.log('Missing fields:', { amount, category_id, transaction_date, type }); // LOG MISSING FIELDS
      return res.status(400).json({ 
        error: 'Missing required fields',
        received: { amount, category_id, transaction_date, type }
      });
    }

 // Add this helper function at the top of your file
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0,
      v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Create new transaction
const createTransaction = async (req, res) => {
  try {
    console.log('Creating transaction with data:', req.body);
    
    const { amount, category_id, description, transaction_date, type } = req.body;
    
    // Validation
    if (!amount || !category_id || !transaction_date || !type) {
      console.log('Missing fields:', { amount, category_id, transaction_date, type });
      return res.status(400).json({ 
        error: 'Missing required fields',
        received: { amount, category_id, transaction_date, type }
      });
    }

    // Generate a valid UUID for the user_id
    const userId = req.userId || generateUUID();
    console.log('Using user_id:', userId);

    const transactionData = {
      amount: parseFloat(amount),
      category_id: parseInt(category_id),
      description: description || '',
      transaction_date,
      type,
      user_id: userId  // Now using valid UUID
    };
    console.log('Sending to Supabase:', transactionData);

    const { data, error } = await supabase
      .from('transactions')
      .insert([transactionData])
      .select();

    if (error) {
      console.error('Supabase error details:', error);
      throw error;
    }
    
    console.log('Transaction created successfully:', data[0]);
    res.status(201).json(data[0]);
  } catch (error) {
    console.error('Error in createTransaction:', error);
    res.status(500).json({ 
      error: error.message,
      details: error.details || null,
      hint: error.hint || null,
      code: error.code || null
    });
  }
};


const transactionData = {
  amount: parseFloat(amount),
  category_id: parseInt(category_id),
  description: description || '',
  transaction_date,
  type,
  user_id: '123e4567-e89b-12d3-a456-426614174000' // Fixed UUID
};
    console.log('Sending to Supabase:', transactionData);

    const { data, error } = await supabase
      .from('transactions')
      .insert([transactionData])
      .select();

    if (error) {
      console.error('Supabase error details:', error); // LOG FULL SUPABASE ERROR
      throw error;
    }
    
    console.log('Transaction created successfully:', data[0]);
    res.status(201).json(data[0]);
  } catch (error) {
    console.error('Error in createTransaction:', error);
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
    const updates = req.body;
    
    console.log(`Updating transaction ${id} with:`, updates);

    const { data, error } = await supabase
      .from('transactions')
      .update(updates)
      .eq('id', id)
      .select();

    if (error) {
      console.error('Supabase error in updateTransaction:', error);
      throw error;
    }
    res.json(data[0]);
  } catch (error) {
    console.error('Error in updateTransaction:', error);
    res.status(500).json({ error: error.message });
  }
};

// Delete transaction
const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`Deleting transaction ${id}`);

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase error in deleteTransaction:', error);
      throw error;
    }
    res.status(204).send();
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