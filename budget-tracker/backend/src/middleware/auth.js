const supabase = require('../config/supabase');

// Helper: Decode JWT without external libraries
function decodeJWT(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        
        // Supabase uses URL-safe base64
        let payload = parts[1]
            .replace(/-/g, '+')
            .replace(/_/g, '/');
        
        // Add padding
        const padded = payload + '='.repeat((4 - payload.length % 4) % 4);
        const decoded = Buffer.from(padded, 'base64').toString('utf-8');
        return JSON.parse(decoded);
    } catch (error) {
        return null;
    }
}

// Middleware: Verify JWT and extract user
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Missing authorization header' });
        }
        
        const token = authHeader.substring(7);
        const decoded = decodeJWT(token);
        
        if (!decoded) {
            return res.status(401).json({ error: 'Invalid token' });
        }
        
        // Check expiration
        const now = Math.floor(Date.now() / 1000);
        if (decoded.exp && decoded.exp < now) {
            return res.status(401).json({ error: 'Token expired' });
        }
        
        // Set user info
        req.user = {
            id: decoded.sub,
            email: decoded.email || 'unknown@example.com'
        };
        
        console.log(`✅ User authenticated: ${req.user.email}`);
        next();
    } catch (error) {
        console.error('Auth error:', error.message);
        res.status(401).json({ error: 'Authentication failed' });
    }
};

// Middleware: Check if user is admin
const requireAdmin = async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({ error: 'Not authenticated' });
        }
        
        const { data, error } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', req.user.id)
            .eq('role', 'admin')
            .single();
        
        if (error || !data) {
            return res.status(403).json({ error: 'Admin access required' });
        }
        
        next();
    } catch (error) {
        res.status(403).json({ error: 'Permission check failed' });
    }
};

module.exports = { authenticate, requireAdmin };