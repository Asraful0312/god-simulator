/* ========================================
   FAITH SYSTEM
   ======================================== */

class FaithManager {
    constructor() {
        this.current = 0;
        this.total = 0; // Lifetime faith earned
        this.multiplier = 1;

        // Milestones for unlocking powers
        this.milestones = [
            { faith: 50, name: 'First Believers', reached: false },
            { faith: 200, name: 'Growing Faith', reached: false, unlock: 'smite' },
            { faith: 500, name: 'Divine Presence', reached: false, unlock: 'shield' },
            { faith: 1000, name: 'Demigod', reached: false },
            { faith: 5000, name: 'True Deity', reached: false }
        ];

        this.unlockedPowers = ['bless', 'heal', 'miracle'];
    }

    add(amount) {
        const gained = amount * this.multiplier;
        this.current += gained;
        this.total += gained;
        this.checkMilestones();
    }

    spend(amount) {
        if (this.current >= amount) {
            this.current -= amount;
            return true;
        }
        return false;
    }

    canAfford(amount) {
        return this.current >= amount;
    }

    checkMilestones() {
        for (const milestone of this.milestones) {
            if (!milestone.reached && this.total >= milestone.faith) {
                milestone.reached = true;
                if (milestone.unlock) {
                    this.unlockedPowers.push(milestone.unlock);
                }
            }
        }
    }

    isPowerUnlocked(power) {
        return this.unlockedPowers.includes(power);
    }

    getNextMilestone() {
        return this.milestones.find(m => !m.reached);
    }
}

window.FaithManager = FaithManager;
