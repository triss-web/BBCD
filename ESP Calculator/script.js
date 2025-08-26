document.addEventListener('DOMContentLoaded', () => {
    // Add event listeners for number formatting
    const inputs = ['cogs', 'rate', 'term', 'monoMonthlyVolume', 'colourMonthlyVolume', 'monoService', 'colourService', 'colourAllocation'];
    inputs.forEach(id => {
        const input = document.getElementById(id);
        input.addEventListener('blur', () => formatNumberInput(input));
        input.addEventListener('focus', () => unformatNumberInput(input));
    });
    loadInputs(); // Load saved inputs and results on page load
});

function formatNumberInput(input) {
    const value = parseFloat(input.value.replace(/[$,]/g, '')) || 0;
    if (input.id === 'cogs') {
        input.value = value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    } else if (input.id === 'rate' || input.id === 'monoService' || input.id === 'colourService') {
        input.value = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } else {
        input.value = value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
}

function unformatNumberInput(input) {
    const value = input.value.replace(/[$,]/g, '');
    input.value = value;
}

function calculateClicks() {
    // Get input values, removing commas and dollar signs
    const cogs = parseFloat(document.getElementById('cogs').value.replace(/[$,]/g, '')) || 0;
    const rate = parseFloat(document.getElementById('rate').value.replace(/,/g, '')) || 0;
    const term = parseInt(document.getElementById('term').value.replace(/,/g, '')) || 1; // Not used in calculation
    const monoMonthlyVolume = parseInt(document.getElementById('monoMonthlyVolume').value.replace(/,/g, '')) || 0;
    const colourMonthlyVolume = parseInt(document.getElementById('colourMonthlyVolume').value.replace(/,/g, '')) || 0;
    const monoService = parseFloat(document.getElementById('monoService').value.replace(/,/g, '')) || 0;
    const colourService = parseFloat(document.getElementById('colourService').value.replace(/,/g, '')) || 0;
    const colourAllocation = parseInt(document.getElementById('colourAllocation').value.replace(/,/g, '')) || 0;

    // Validate inputs
    if (cogs < 0 || rate < 0 || monoMonthlyVolume < 0 || colourMonthlyVolume < 0 || monoService < 0 || colourService < 0) {
        alert('All inputs must be non-negative.');
        return;
    }
    if (colourAllocation < 0 || colourAllocation > 100) {
        alert('Colour Allocation must be between 0 and 100.');
        return;
    }
    if (monoMonthlyVolume === 0 && colourMonthlyVolume === 0) {
        alert('At least one of Mono Monthly Volume or Colour Monthly Volume must be non-zero.');
        return;
    }
    if (monoMonthlyVolume === 0 && (1 - colourAllocation / 100) > 0) {
        alert('Mono Monthly Volume cannot be zero when Colour Allocation is less than 100%.');
        return;
    }
    if (colourMonthlyVolume === 0 && colourAllocation > 0) {
        alert('Colour Monthly Volume cannot be zero when Colour Allocation is greater than 0%.');
        return;
    }

    // Calculate Rent, ESP Click, Mono ESP Click Cost, Colour ESP Click Cost, and Total Monthly Cost
    const rent = (cogs * rate) / 100;
    const totalVolume = monoMonthlyVolume + colourMonthlyVolume;
    const espClick = totalVolume > 0 ? rent / totalVolume : 0;
    const colourRent = rent * (colourAllocation / 100);
    const monoRent = rent * (1 - colourAllocation / 100);
    const colourEspClickCost = colourMonthlyVolume > 0 ? (colourRent / colourMonthlyVolume) + (colourService / 100) : 0;
    const monoEspClickCost = monoMonthlyVolume > 0 ? (monoRent / monoMonthlyVolume) + (monoService / 100) : 0;
    const totalMonthlyCost = (monoEspClickCost * monoMonthlyVolume) + (colourEspClickCost * colourMonthlyVolume);

    // Calculate cents values for Mono ESP Click Cost and Colour ESP Click Cost
    const monoEspClickCostCents = (monoEspClickCost * 100).toFixed(2);
    const colourEspClickCostCents = (colourEspClickCost * 100).toFixed(2);

    // Determine ESP Indicator and Explanation
    const conditions = {
        monoVolume: monoMonthlyVolume > 200,
        colourVolume: colourMonthlyVolume > 100,
        monoClickVsService: monoEspClickCost > (monoService / 100),
        colourClickVsService: colourEspClickCost > (colourService / 100),
        colourVsMono: colourEspClickCost > monoEspClickCost
    };
    const isRealEsp = Object.values(conditions).every(condition => condition);
    const espIndicator = isRealEsp ? 'REAL ESP' : 'CONDITIONAL ESP';
    const espIndicatorClass = isRealEsp ? 'esp-real' : 'esp-conditional';
    let espExplanation = '';
    if (!isRealEsp) {
        const reasons = [];
        if (!conditions.monoVolume) reasons.push('Mono Monthly Volume is not greater than 200.');
        if (!conditions.colourVolume) reasons.push('Colour Monthly Volume is not greater than 100.');
        if (!conditions.monoClickVsService) reasons.push('Mono ESP Click Cost is not greater than Mono Service.');
        if (!conditions.colourClickVsService) reasons.push('Colour ESP Click Cost is not greater than Colour Service.');
        if (!conditions.colourVsMono) reasons.push('Colour ESP Click Cost is not greater than Mono ESP Click Cost.');
        espExplanation = reasons.length > 0 ? 'Reasons REAL ESP conditions not met:<ul>' + reasons.map(r => `<li>${r}</li>`).join('') + '</ul>' : '';
    }

    // Display results
    document.getElementById('rent').textContent = rent.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    document.getElementById('espClick').textContent = espClick.toFixed(4);
    document.getElementById('monoEspClickCost').textContent = monoEspClickCost.toFixed(4);
    document.getElementById('colourEspClickCost').textContent = colourEspClickCost.toFixed(4);
    document.getElementById('totalMonthlyCost').textContent = totalMonthlyCost.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    document.getElementById('monoEspClickCostCents').textContent = monoEspClickCostCents;
    document.getElementById('colourEspClickCostCents').textContent = colourEspClickCostCents;
    document.getElementById('espIndicator').textContent = espIndicator;
    document.getElementById('espIndicator').className = `esp-indicator ${espIndicatorClass}`;
    document.getElementById('espExplanation').innerHTML = espExplanation;

    // Save inputs and results
    saveInputs({
        cogs,
        rate,
        term,
        monoMonthlyVolume,
        colourMonthlyVolume,
        monoService,
        colourService,
        colourAllocation,
        rent,
        espClick,
        monoEspClickCost,
        colourEspClickCost,
        totalMonthlyCost,
        monoEspClickCostCents,
        colourEspClickCostCents,
        espIndicator,
        espIndicatorClass,
        espExplanation
    });
}

function resetForm() {
    // Clear input fields
    document.getElementById('cogs').value = '';
    document.getElementById('rate').value = '';
    document.getElementById('term').value = '';
    document.getElementById('monoMonthlyVolume').value = '';
    document.getElementById('colourMonthlyVolume').value = '';
    document.getElementById('monoService').value = '';
    document.getElementById('colourService').value = '';
    document.getElementById('colourAllocation').value = '';

    // Clear results
    document.getElementById('rent').textContent = '$0.00';
    document.getElementById('espClick').textContent = '0';
    document.getElementById('monoEspClickCost').textContent = '0';
    document.getElementById('colourEspClickCost').textContent = '0';
    document.getElementById('totalMonthlyCost').textContent = '$0.00';
    document.getElementById('monoEspClickCostCents').textContent = '0';
    document.getElementById('colourEspClickCostCents').textContent = '0';
    document.getElementById('espIndicator').textContent = '';
    document.getElementById('espIndicator').className = 'esp-indicator';
    document.getElementById('espExplanation').innerHTML = '';

    // Clear localStorage
    localStorage.removeItem('calculatorData');
}

function saveInputs(data) {
    localStorage.setItem('calculatorData', JSON.stringify(data));
}

function loadInputs() {
    const savedData = localStorage.getItem('calculatorData');
    if (savedData) {
        const data = JSON.parse(savedData);
        document.getElementById('cogs').value = data.cogs ? Number(data.cogs).toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : '';
        document.getElementById('rate').value = data.rate ? Number(data.rate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
        document.getElementById('term').value = data.term ? Number(data.term).toLocaleString('en-US') : '';
        document.getElementById('monoMonthlyVolume').value = data.monoMonthlyVolume ? Number(data.monoMonthlyVolume).toLocaleString('en-US') : '';
        document.getElementById('colourMonthlyVolume').value = data.colourMonthlyVolume ? Number(data.colourMonthlyVolume).toLocaleString('en-US') : '';
        document.getElementById('monoService').value = data.monoService ? Number(data.monoService).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
        document.getElementById('colourService').value = data.colourService ? Number(data.colourService).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
        document.getElementById('colourAllocation').value = data.colourAllocation ? Number(data.colourAllocation).toLocaleString('en-US') : '';
        document.getElementById('rent').textContent = (data.rent || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
        document.getElementById('espClick').textContent = (data.espClick || 0).toFixed(4);
        document.getElementById('monoEspClickCost').textContent = (data.monoEspClickCost || 0).toFixed(4);
        document.getElementById('colourEspClickCost').textContent = (data.colourEspClickCost || 0).toFixed(4);
        document.getElementById('totalMonthlyCost').textContent = (data.totalMonthlyCost || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
        document.getElementById('monoEspClickCostCents').textContent = (data.monoEspClickCostCents || 0).toFixed(2);
        document.getElementById('colourEspClickCostCents').textContent = (data.colourEspClickCostCents || 0).toFixed(2);
        document.getElementById('espIndicator').textContent = data.espIndicator || '';
        document.getElementById('espIndicator').className = `esp-indicator ${data.espIndicatorClass || ''}`;
        document.getElementById('espExplanation').innerHTML = data.espExplanation || '';
    }
}