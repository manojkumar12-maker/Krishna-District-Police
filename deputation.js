// Deputation Module

function renderDepTiles() {
    const container = document.getElementById('depSubTiles');
    if (!container) return;

    const groupedParents = Object.keys(depUnitGroups);
    const childrenInGroup = new Set();
    Object.values(depUnitGroups).forEach(arr => arr.forEach(u => childrenInGroup.add(u)));

    const standalone = depUnits.filter(u => !childrenInGroup.has(u));

    let html = '';

    groupedParents.forEach(parent => {
        html += `<div class="sub-tile dep-group-tile" onclick="showDepGroup('${escapeQuotes(parent)}', this)">${parent} ▸</div>`;
        html += `<div class="dep-group-children" id="depGroup_${parent.replace(/[^a-zA-Z0-9]/g, '_')}" style="display:none;">`;
        depUnitGroups[parent].forEach(child => {
            html += `<div class="sub-tile dep-child-tile" onclick="showDepUnit('${escapeQuotes(child)}', this)">${child}</div>`;
        });
        html += `</div>`;
    });

    standalone.forEach(unit => {
        html += `<div class="sub-tile" onclick="showDepUnit('${escapeQuotes(unit)}', this)">${unit}</div>`;
    });

    container.innerHTML = html;
}

function showDepGroup(groupName, el) {
    const groupId = 'depGroup_' + groupName.replace(/[^a-zA-Z0-9]/g, '_');
    const childrenDiv = document.getElementById(groupId);
    if (!childrenDiv) return;

    const isOpen = childrenDiv.classList.contains('open');
    if (isOpen) {
        childrenDiv.classList.remove('open');
        childrenDiv.style.display = 'none';
        el.textContent = groupName + ' ▸';
        el.classList.remove('active');
    } else {
        childrenDiv.classList.add('open');
        childrenDiv.style.display = 'grid';
        el.textContent = groupName + ' ▾';
        el.classList.add('active');
    }
}

function updateDepConsolidated() {
    const tbody = document.getElementById('depConsolidatedBody');
    let html = '';
    let totalSanc = 0, totalActual = 0, totalVac = 0;

    depRanks.forEach(rank => {
        let sanctioned = 0;
        depUnits.forEach(u => {
            if (depSanctionedData[u] && depSanctionedData[u][rank]) {
                sanctioned += depSanctionedData[u][rank];
            }
        });

        const actual = allPersonnel.filter(p => p.is_on_deployment && p.rank === rank).length;
        const vac = sanctioned - actual;

        totalSanc += sanctioned;
        totalActual += actual;
        totalVac += vac;

        html += `<tr>
            <td>${rank}</td>
            <td>${sanctioned}</td>
            <td>${actual}</td>
            <td style="color:${vac > 0 ? '#ffeb3b' : vac < 0 ? 'orange' : '#4caf50'}">${vac > 0 ? vac : vac < 0 ? '+' + Math.abs(vac) + ' (Excess)' : '0'}</td>
        </tr>`;
    });

    html += `<tr style="font-weight: bold; background-color: rgba(0,0,0,0.1);">
        <td>TOTAL</td>
        <td>${totalSanc}</td>
        <td>${totalActual}</td>
        <td style="color:${totalVac > 0 ? '#ffeb3b' : totalVac < 0 ? 'orange' : '#4caf50'}">${totalVac > 0 ? totalVac : totalVac < 0 ? '+' + Math.abs(totalVac) + ' (Excess)' : '0'}</td>
    </tr>`;

    tbody.innerHTML = html;
}

function showDepUnit(unitName, el) {
    depCurrentUnit = unitName;
    const parent = el.parentElement;
    parent.querySelectorAll('.sub-tile').forEach(t => t.classList.remove('active'));
    el.classList.add('active');

    const depUnitStrength = document.getElementById('depUnitStrength');
    depUnitStrength.innerHTML = `<h3>${unitName} - Strength Particulars</h3>`;

    // Build strength table
    let html = '<div class="table-scroll" role="region" aria-label="Deputation unit strength" tabindex="0"><table class="dep-consol-table" id="depUnitStrengthTable">';
    html += '<thead><tr><th>Rank</th><th>Sanctioned</th><th>Actual</th><th>Vacancies</th></tr></thead><tbody>';

    let totalSanc = 0, totalActual = 0, totalVac = 0;

    depRanks.forEach(rank => {
        const sanctioned = depSanctionedData[unitName] ? depSanctionedData[unitName][rank] || 0 : 0;
        const actual = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === unitName && p.rank === rank).length;
        const vac = sanctioned - actual;

        totalSanc += sanctioned;
        totalActual += actual;
        totalVac += vac;

        const vacStyle = vac > 0 ? '#ffeb3b' : vac < 0 ? 'orange' : '#4caf50';
        const vacText = vac > 0 ? vac : vac < 0 ? '+' + Math.abs(vac) + ' (Excess)' : '0';

        const sancCell = userRole === 'ADMIN'
            ? `<input type="number" class="dep-sranctioned-input" value="${sanctioned}" min="0" onchange="updateDepSanctioned('${unitName}', '${rank}', this.value)" style="width:60px;padding:3px;border:1px solid #ccc;border-radius:3px;text-align:center;font-size:12px;">`
            : sanctioned;

        html += `<tr>
            <td>${rank}</td>
            <td>${sancCell}</td>
            <td>${actual}</td>
            <td style="color:${vacStyle}">${vacText}</td>
        </tr>`;
    });

    const totalVacStyle = totalVac > 0 ? '#ffeb3b' : totalVac < 0 ? 'orange' : '#4caf50';
    const totalVacText = totalVac > 0 ? totalVac : totalVac < 0 ? '+' + Math.abs(totalVac) + ' (Excess)' : '0';

    html += `<tr style="font-weight:bold;background-color:rgba(0,0,0,0.1);">
        <td>TOTAL</td>
        <td>${totalSanc}</td>
        <td>${totalActual}</td>
        <td style="color:${totalVacStyle}">${totalVacText}</td>
    </tr>`;

    html += '</tbody></table></div>';

    // Export and More Details buttons
    html += `<div style="margin-top:15px;display:flex;gap:10px;flex-wrap:wrap;">
        <button class="action-btn btn-primary" onclick="exportDepUnitStrength('${escapeQuotes(unitName)}')">Export CSV</button>
        <button class="action-btn btn-primary" onclick="exportDepUnitStrengthPDF('${escapeQuotes(unitName)}')">Export PDF</button>
        <button class="action-btn btn-primary" onclick="toggleDepPersonnelDetails()">More Details</button>
    </div>`;

    depUnitStrength.innerHTML += html;

    // Show the detail section
    document.getElementById('deputationDetail').classList.add('visible');

    // Personnel details section (hidden by default)
    const personnelDetails = document.createElement('div');
    personnelDetails.id = 'depPersonnelDetails';
    personnelDetails.style.marginTop = '20px';
    personnelDetails.style.display = 'none';
    personnelDetails.innerHTML = `
        <h4 style="color: var(--primary); margin-bottom: 10px;">Personnel Details</h4>
        <div class="search-box" style="margin-bottom: 15px;">
            <input type="text" id="depSearchInput" aria-label="Search deputation personnel" class="search-input" placeholder="Search by name, genl.no, rank, or type..." oninput="filterDepPersonnel()">
        </div>
        <div style="margin-bottom:10px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="action-btn btn-primary" onclick="exportDepUnitPersonnel('${escapeQuotes(unitName)}')">Export CSV</button>
            <button class="action-btn btn-primary" onclick="exportDepUnitPersonnelPDF('${escapeQuotes(unitName)}')">Export PDF</button>
        </div>
        <div class="table-scroll" role="region" aria-label="Deputation personnel records" tabindex="0">
        <table id="deputationTable" style="display:none;">
            <thead>
                <tr><th>Sl.No</th><th>Name</th><th>Rank</th><th>Genl.No</th><th>Type</th><th>District</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody id="deputationTableBody"></tbody>
        </table>
        </div>
        <div id="deputationEmpty" class="empty-state">No personnel in this unit.</div>
    `;
    depUnitStrength.appendChild(personnelDetails);

    loadDepUnitPersonnel();
}

function toggleDepPersonnelDetails() {
    const section = document.getElementById('depPersonnelDetails');
    if (section) {
        section.style.display = section.style.display === 'none' ? 'block' : 'none';
    }
}

function exportDepUnitStrength(unitName) {
    let csv = `Rank,Sanctioned,Actual,Vacancies\n`;
    depRanks.forEach(rank => {
        const sanctioned = depSanctionedData[unitName] ? depSanctionedData[unitName][rank] || 0 : 0;
        const actual = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === unitName && p.rank === rank).length;
        const vac = sanctioned - actual;
        csv += `${rank},${sanctioned},${actual},${vac}\n`;
    });
    downloadFile(csv, `${unitName.replace(/[^a-zA-Z0-9]/g, '_')}_Strength.csv`, 'text/csv');
    showToast('Exported to CSV!', 'success');
}

function exportDepUnitPersonnel(unitName) {
    const data = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === unitName);
    if (data.length === 0) {
        showToast('No personnel to export', 'error');
        return;
    }
    let csv = `Sl.No,Name,Rank,Genl.No,Type,District,Present District,Gender,Present Working,Status,DOB,Caste,Education,Promotion Date,Phone,Punishments,Deputation,Dep.Unit,Dep.Date\n`;
    data.forEach((p, i) => {
        csv += `${i+1},"${p.name}","${p.rank}","${p.genl_no}","${p.personnel_type}","${p.district}","${p.present_district || ''}","${p.gender || ''}","${p.present_working || ''}","${p.status}","${p.date_of_birth || ''}","${p.caste || ''}","${p.education || ''}","${p.date_of_promotion || ''}","${p.phone_number || ''}","${p.punishments || ''}","${p.is_on_deployment ? 'Yes' : 'No'}","${p.deployment_unit || ''}","${p.date_of_deployment || ''}"\n`;
    });
    downloadFile(csv, `${unitName.replace(/[^a-zA-Z0-9]/g, '_')}_Personnel.csv`, 'text/csv');
    showToast('Exported to CSV!', 'success');
}

function exportDepUnitStrengthPDF(unitName) {
    let totalSanc = 0, totalActual = 0, totalVac = 0;
    depRanks.forEach(rank => {
        const sanctioned = depSanctionedData[unitName] ? depSanctionedData[unitName][rank] || 0 : 0;
        const actual = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === unitName && p.rank === rank).length;
        totalSanc += sanctioned;
        totalActual += actual;
        totalVac += sanctioned - actual;
    });

    const printWind = window.open('', '', 'width=800,height=600');
    printWind.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Deputation Unit Strength</title>
            <style>
                body { font-family: serif; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #000; padding: 8px; text-align: center; }
                h2, h3 { text-align: center; }
                .summary { display: flex; justify-content: space-around; margin: 20px 0; font-size: 18px; }
                @media print { .no-print { display: none; } }
            </style>
        </head>
        <body>
            <h2>Deputation Unit Strength</h2>
            <h3>${unitName}</h3>
            <div class="summary">
                <div><b>Sanctioned:</b> ${totalSanc}</div>
                <div><b>Actual:</b> ${totalActual}</div>
                <div><b>Vacancies:</b> ${totalVac}</div>
            </div>
            <table>
                <thead>
                    <tr><th>Rank</th><th>Sanctioned</th><th>Actual</th><th>Vacancies</th></tr>
                </thead>
                <tbody>
                    ${depRanks.map(rank => {
                        const sanctioned = depSanctionedData[unitName] ? depSanctionedData[unitName][rank] || 0 : 0;
                        const actual = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === unitName && p.rank === rank).length;
                        const vac = sanctioned - actual;
                        return `<tr><td>${rank}</td><td>${sanctioned}</td><td>${actual}</td><td>${vac}</td></tr>`;
                    }).join('')}
                    <tr style="font-weight:bold;"><td>TOTAL</td><td>${totalSanc}</td><td>${totalActual}</td><td>${totalVac}</td></tr>
                </tbody>
            </table>
            <br>
            <button class="no-print" onclick="window.print()">Print</button>
        </body>
        </html>
    `);
    printWind.document.close();
}

function exportDepUnitPersonnelPDF(unitName) {
    const data = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === unitName);
    if (data.length === 0) {
        showToast('No personnel to export', 'error');
        return;
    }

    const printWind = window.open('', '', 'width=1200,height=800');
    printWind.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Deputation Unit Personnel</title>
            <style>
                body { font-family: serif; margin: 20px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 10px; }
                th, td { border: 1px solid #000; padding: 4px; text-align: left; word-wrap: break-word; }
                th { background: #f0f0f0; }
                h2, h3 { text-align: center; }
                @media print {
                    .no-print { display: none; }
                    @page { size: landscape; margin: 10mm; }
                    body { margin: 0; }
                    table { font-size: 9px; }
                    th, td { padding: 3px; }
                }
            </style>
        </head>
        <body>
            <h2>Deputation Unit Personnel</h2>
            <h3>${unitName} (${data.length} records)</h3>
            <table>
                <thead>
                    <tr>
                        <th>Sl.No</th><th>Name</th><th>Rank</th><th>Genl.No</th><th>Type</th><th>District</th>
                        <th>Present Dist</th><th>Gender</th><th>Present Working</th><th>Status</th><th>DOB</th>
                        <th>Caste</th><th>Education</th><th>Promo.Date</th><th>Phone</th><th>Punishments</th><th>Dep.Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map((p, i) => `<tr>
                        <td>${i+1}</td>
                        <td>${p.name}</td>
                        <td>${p.rank}</td>
                        <td>${p.genl_no}</td>
                        <td>${p.personnel_type}</td>
                        <td>${p.district}</td>
                        <td>${p.present_district || '-'}</td>
                        <td>${p.gender || '-'}</td>
                        <td>${p.present_working || '-'}</td>
                        <td>${p.status}</td>
                        <td>${p.date_of_birth || '-'}</td>
                        <td>${p.caste || '-'}</td>
                        <td>${p.education || '-'}</td>
                        <td>${p.date_of_promotion || '-'}</td>
                        <td>${p.phone_number || '-'}</td>
                        <td>${p.punishments || '-'}</td>
                        <td>${p.date_of_deployment || '-'}</td>
                    </tr>`).join('')}
                </tbody>
            </table>
            <br>
            <button class="no-print" onclick="window.print()">Print</button>
        </body>
        </html>
    `);
    printWind.document.close();
}

function loadDepUnitPersonnel() {
    const data = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === depCurrentUnit);
    renderDepPersonnel(data);
}

function renderDepPersonnel(data) {
    const depUnitStrength = document.getElementById('depUnitStrength');
    const personnelTable = depUnitStrength.querySelector('#deputationTable');
    const personnelEmpty = depUnitStrength.querySelector('#deputationEmpty');

    if (data.length === 0) {
        personnelTable.style.display = 'none';
        personnelEmpty.style.display = 'block';
    } else {
        personnelTable.style.display = 'table';
        personnelEmpty.style.display = 'none';
        depUnitStrength.querySelector('#deputationTableBody').innerHTML = data.map((p, i) => {
            let actionCell = `<button class="action-btn btn-primary" onclick="showPersonnelDetail('${p.id}')">Details</button>`;
            if (userRole === 'ADMIN') {
                actionCell += ` <button class="action-btn btn-primary" onclick="editPersonnel('${p.id}')">Edit</button>
                              <button class="action-btn btn-danger" onclick="deletePersonnelRecord('${p.id}')">Del</button>`;
            }
            return `
            <tr>
                <td>${i+1}</td>
                <td>${escapeHtml(p.name)}</td>
                <td>${escapeHtml(p.rank)}</td>
                <td>${escapeHtml(p.genl_no)}</td>
                <td>${escapeHtml(p.personnel_type)}</td>
                <td>${escapeHtml(p.district)}</td>
                <td style="color:${p.status === 'Present' ? 'green' : 'red'}">${escapeHtml(p.status)}</td>
                <td>${actionCell}</td>
            </tr>
        `;
        }).join('');
    }
}

function filterDepPersonnel() {
    const searchTerm = document.getElementById('depSearchInput').value.toLowerCase().trim();
    let data = allPersonnel.filter(p => p.is_on_deployment && p.deployment_unit === depCurrentUnit);

    if (searchTerm) {
        data = data.filter(p => 
            p.name.toLowerCase().includes(searchTerm) ||
            p.genl_no.toLowerCase().includes(searchTerm) ||
            p.rank.toLowerCase().includes(searchTerm) ||
            p.personnel_type.toLowerCase().includes(searchTerm)
        );
    }

    renderDepPersonnel(data);
}

async function updateDepSanctioned(unitName, rank, value) {
    const val = parseInt(value) || 0;

    try {
        await updateDeputationStrength(unitName, rank, val);

        if (!depSanctionedData[unitName]) depSanctionedData[unitName] = {};
        depSanctionedData[unitName][rank] = val;

        // Refresh the display
        const activeTile = document.querySelector('.sub-tile.active');
        if (activeTile) {
            showDepUnit(unitName, activeTile);
        }

        updateDepConsolidated();
        showToast('Sanctioned strength updated', 'success');
    } catch (e) {
        showToast('Error updating sanctioned strength', 'error');
    }
}
