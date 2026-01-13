/* ========================================
   UTILITY FUNCTIONS
   ======================================== */

const Utils = {
    // Random number between min and max (inclusive)
    random: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min,
    
    // Random float between min and max
    randomFloat: (min, max) => Math.random() * (max - min) + min,
    
    // Random element from array
    randomElement: (arr) => arr[Math.floor(Math.random() * arr.length)],
    
    // Distance between two points
    distance: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
    
    // Clamp value between min and max
    clamp: (value, min, max) => Math.max(min, Math.min(max, value)),
    
    // Linear interpolation
    lerp: (start, end, t) => start + (end - start) * t,
    
    // Check if point is inside circle
    pointInCircle: (px, py, cx, cy, radius) => {
        return Utils.distance(px, py, cx, cy) <= radius;
    },
    
    // Check if two circles overlap
    circlesOverlap: (x1, y1, r1, x2, y2, r2) => {
        return Utils.distance(x1, y1, x2, y2) < r1 + r2;
    },
    
    // Get angle between two points
    angleBetween: (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1),
    
    // Move towards target
    moveTowards: (current, target, maxDelta) => {
        if (Math.abs(target - current) <= maxDelta) return target;
        return current + Math.sign(target - current) * maxDelta;
    },
    
    // Generate random name
    generateName: () => {
        const prefixes = ['Al', 'Be', 'Ca', 'Da', 'El', 'Fa', 'Ga', 'Ha', 'Io', 'Ja', 'Ka', 'La', 'Ma', 'Na', 'Or', 'Pa', 'Qu', 'Ra', 'Sa', 'Ta', 'Um', 'Va', 'Wa', 'Xa', 'Ya', 'Za'];
        const middles = ['ri', 'na', 'lo', 'mi', 'ko', 'ta', 'su', 'ra', 'li', 'mo', 'ne', 'vi', 'do', 'ka', 'si'];
        const suffixes = ['an', 'us', 'is', 'os', 'en', 'ar', 'or', 'el', 'ia', 'io', 'a', 'o', 'e'];
        
        let name = Utils.randomElement(prefixes);
        if (Math.random() > 0.4) name += Utils.randomElement(middles);
        name += Utils.randomElement(suffixes);
        return name;
    },
    
    // Generate species colors
    generateSpeciesColors: () => {
        const hue = Utils.random(0, 360);
        return {
            primary: `hsl(${hue}, 70%, 50%)`,
            secondary: `hsl(${hue}, 60%, 40%)`,
            light: `hsl(${hue}, 80%, 70%)`,
            dark: `hsl(${hue}, 60%, 30%)`
        };
    },
    
    // Easing functions
    easing: {
        easeOutQuad: t => t * (2 - t),
        easeInQuad: t => t * t,
        easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
        easeOutElastic: t => {
            const p = 0.3;
            return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
        }
    },
    
    // Format large numbers
    formatNumber: (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return Math.floor(num).toString();
    },
    
    // Shuffle array
    shuffle: (arr) => {
        const result = [...arr];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    },
    
    // Deep clone object
    clone: (obj) => JSON.parse(JSON.stringify(obj)),
    
    // Throttle function calls
    throttle: (func, limit) => {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};

// Make Utils globally available
window.Utils = Utils;
