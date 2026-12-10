async function name(params) {

}
/**
 * Application entry point for rendering equipment and loan data.
 * @module app
 */

import { dataService } from './dataService.js';

window.addEventListener("DOMContentLoaded", start);

/**
 * Render the equipment and loans.
 */


function start() {
    renderEquipmentList();
    renderActiveLoans();
    populateCategories();

    document.getElementById('equipment-dropdown')
    addEventListener('change', renderEquipmentList);
    document.getElementById('equipment-list')
        .addEventListener('click', openCheckoutModal);

    document.getElementById('checkout-form')
        .addEventListener('submit', submitCheckout);

    document.getElementById('cancel-checkout')
        .addEventListener('click', () => {
            document.getElementById('checkout-modal').close();
        });
}



/**
 * Render the equipment list into the page.
 * This loads all equipment items from localStorage via dataService,
 * then creates HTML cards for each item.
 */
async function renderEquipmentList() {
    const container = document.getElementById('equipment-list');
    const items = await dataService.getEquipment();
    const selectedCategory = document.getElementById('equipment-dropdown').value;

    const filteredItems = selectedCategory && selectedCategory !== 'ALL'
        ? items.filter(item => item.category === selectedCategory)
        : items;

    container.innerHTML = filteredItems.map(item => `
        <li class="equipment-card status-${item.status}">
            <h3>${item.name}</h3>
            <span class="badge">${item.category}</span>
            <p>Status: <strong>${item.status}</strong></p>

            ${item.status === 'available' ? `
                <button type="button"
                    class="btn checkout-button"
                    data-equipment-id="${item.id}">
                    Checkout
                </button>
            ` : ''}
        </li>
    `).join('');
}


/**
 * Render the list of active loans into the page.
 * It also looks up the equipment name for each loan.
 */
async function renderActiveLoans() {
    const container = document.getElementById('active-loans-list');
    const loans = await dataService.getLoans();
    const equipment = await dataService.getEquipment();

    const activeLoans = loans.filter(loan => loan.status === 'active');


    if (activeLoans.length === 0) {
        container.innerHTML = '<p>No active loans.</p>';
        return;
    }

    container.innerHTML = activeLoans.map(loan => {
        const item = equipment.find(e => e.id === loan.equipmentId);
        return `
    <div class="loan-card" data-loan-id="${loan.id}">
        <h4>${item ? item.name : 'Unknown Equipment'}</h4>
        <p><strong>Borrower:</strong> ${loan.borrowerName} (${loan.borrowerEmail})</p>
        <p><strong>Due Date:</strong> ${loan.dueDate}</p>
    </div>
    `;
    }).join('');
}

async function openCheckoutModal(event) {
    const button = event.target.closest('.checkout-button');

    if (!button) return;

    const equipmentId = button.dataset.equipmentId;
    const equipment = await dataService.getEquipment();
    const item = equipment.find(e => e.id === equipmentId);

    if (!item || item.status !== 'available') return;

    document.getElementById('checkout-form').reset();
    document.getElementById('equipment-id').value = item.id;
    document.getElementById('checkout-equipment-name').textContent =
        `Equipment: ${item.name}`;

    document.getElementById('checkout-error').textContent = '';

    document.getElementById('checkout-modal').showModal();
}


async function submitCheckout(event) {
    event.preventDefault();

    const equipmentId = document.getElementById('equipment-id').value;
    const borrowerName = document.getElementById('borrower-name').value.trim();
    const borrowerEmail = document.getElementById('borrower-email').value.trim();
    const dueDate = document.getElementById('return-date').value;

    const error = document.getElementById('checkout-error');

    if (!borrowerName || !borrowerEmail || !dueDate) {
        error.textContent = 'Please complete all fields.';
        return;
    }

    try {
        await dataService.saveLoan({
            equipmentId,
            borrowerName,
            borrowerEmail,
            dueDate
        });

        document.getElementById('checkout-modal').close();

        await renderEquipmentList();
        await renderActiveLoans();

    } catch (err) {
        error.textContent = 'Unable to save the loan. Please try again.';
        console.error('Checkout failed:', err);
    }
}
async function populateCategories() {
    const equipment = await dataService.getEquipment();
    const dropdown = document.getElementById("equipment-dropdown");

    const catergories = [...new Set(equipment.map(item => item.category))];

    dropdown.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "ALL";
    allOption.textContent = "All";
    dropdown.appendChild(allOption);

    catergories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        dropdown.appendChild(option);
    });
}

   
