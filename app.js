// Main Application Entry Point

function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast';
    if (type === 'success') toast.classList.add('success');
    else if (type === 'error') toast.classList.add('error');
    else if (type === 'loading') toast.classList.add('loading');
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showLoading() {
    document.getElementById('loadingSpinner').classList.add('show');
}

function hideLoading() {
    document.getElementById('loadingSpinner').classList.remove('show');
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Attach event listeners
    document.getElementById('loginForm').addEventListener('submit', function(event) {
        event.preventDefault();
        if (!document.getElementById('loginBtn').disabled) handleAuth();
    });

    const tileSelector = 'div.sub-tile[onclick], div.rank-tile[onclick], div.dep-child-tile[onclick]';
    const main = document.getElementById('mainContainer');
    function makeTilesAccessible(root) {
        const tiles = [...root.querySelectorAll(tileSelector)];
        if (root.matches(tileSelector)) tiles.unshift(root);
        for (const tile of tiles) {
            tile.setAttribute('role', 'button');
            tile.tabIndex = 0;
        }
    }
    makeTilesAccessible(main);
    new MutationObserver(records => {
        for (const record of records) {
            for (const node of record.addedNodes) {
                if (node.nodeType === 1) makeTilesAccessible(node);
            }
        }
    }).observe(main, { childList: true, subtree: true });
    main.addEventListener('keydown', event => {
        if (event.target.matches(tileSelector) && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            event.target.click();
        }
    });

    // Calculated fields for personnel modal
    const dobInput = document.getElementById('dateOfBirth');
    const retirementInput = document.getElementById('dateOfRetirement');
    if (dobInput && retirementInput) {
        dobInput.addEventListener('change', function() {
            retirementInput.value = calculateRetirementDate(this.value) || '';
        });
    }

    const joiningInput = document.getElementById('dateOfJoiningPresent');
    const fiveYearsInput = document.getElementById('fiveYearsCompleted');
    if (joiningInput && fiveYearsInput) {
        joiningInput.addEventListener('change', function() {
            fiveYearsInput.value = calculateFiveYearsCompleted(this.value) || '';
        });
    }

    // Check if user is already logged in
    checkAuth();
});
