const supabase = require('../config/supabase');

// Middleware to verify JWT token
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }
        
        const token = authHeader.split(' ')[1];
        
        const { data: { user }, error } = await supabase.auth.getUser(token);
        
        if (error || !user) {
            return res.status(401).json({ error: 'Invalid token' });
        }
        
        req.user = user;
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(401).json({ error: 'Authentication failed' });
    }
};

// Middleware to check if user is admin
const requireAdmin = async (req, res, next) => {
    try {
        const { data: roles, error } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', req.user.id)
            .eq('role', 'admin')
            .single();
        
        if (error || !roles) {
            return res.status(403).json({ error: 'Admin access required' });
        }
        
        next();
    } catch (error) {
        console.error('Admin check error:', error);
        res.status(403).json({ error: 'Admin access required' });
    }
};

module.exports = { authenticate, requireAdmin };