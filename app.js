

/**
 * Application entry point for rendering equipment and loan data.
 * @module app
 */

import { dataService } from './dataService.js';

window.addEventListener("DOMContentLoaded", start);

function start() {
    renderEquipmentList();
    renderActiveLoans();
    populateCategories();

    document.getElementById('equipment-dropdown')
        .addEventListener('change', renderEquipmentList);

    let searchTimeout;

    document.getElementById('equipment-search')
        .addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(renderEquipmentList, 300);
        });

    document.getElementById('equipment-list')
        .addEventListener('click', openCheckoutModal);

    document.getElementById('active-loans-list')
        .addEventListener('click', returnEquipment);

    document.getElementById('checkout-form')
        .addEventListener('submit', submitCheckout);

    document.getElementById('cancel-checkout')
        .addEventListener('click', () => {
            document.getElementById('checkout-modal').close();
        });
}
async function renderEquipmentList() {
    const container = document.getElementById('equipment-list');
    const items = await dataService.getEquipment();
    const selectedCategory = document.getElementById('equipment-dropdown').value;

    const searchTerm = document.getElementById('equipment-search')
        .value.trim().toLowerCase();

    const filteredItems = items.filter(item => {
        const matchesCategory = !selectedCategory
            || selectedCategory.toUpperCase() === 'ALL'
            || item.category === selectedCategory;

        const matchesSearch =
            item.name.toLowerCase().includes(searchTerm)
            || item.id.toLowerCase().includes(searchTerm);

        return matchesCategory && matchesSearch;
    });

    container.replaceChildren();
    if (filteredItems.length === 0) {
        const message = document.createElement('p');
        message.textContent = 'No equipment found.';
        container.appendChild(message);
        return;
    }
    filteredItems.forEach(item => {
        const card = document.createElement('li');
        card.className = 'equipment-card';
        if (["available", "loaned"].includes(item.status)) {
            card.classList.add(item.status);
        }

        const heading = document.createElement('h3');
        heading.textContent = item.name;

        const category = document.createElement('p');
        category.textContent = `Category: ${item.category}`;

        const status = document.createElement('p');
        status.textContent = `Status: ${item.status}`;

        card.append(heading, category, status);

        if (item.status === 'available') {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn checkout-button';
            button.dataset.equipmentId = item.id;
            button.textContent = 'Checkout';
            card.appendChild(button);
        }

        container.appendChild(card);
    });
}
async function renderActiveLoans() {
    const container = document.getElementById('active-loans-list');
    const loans = await dataService.getLoans();
    const equipment = await dataService.getEquipment();

    const activeLoans = loans.filter(loan => loan.status === 'active');
    const overdueLoans = activeLoans.filter(loan => isOverdue(loan.dueDate));

    container.replaceChildren();

    if (activeLoans.length === 0) {
        const message = document.createElement('p');
        message.textContent = 'No active loans.';
        container.appendChild(message);
        return;
    }

    activeLoans.forEach(loan => {
        const item = equipment.find(e => e.id === loan.equipmentId);

        const card = document.createElement('div');
        card.className = 'loan-card';
        card.dataset.loanId = loan.id;
        if (isOverdue(loan.dueDate)) {
            card.classList.add('overdue');
        }

        const heading = document.createElement('h4');
        heading.textContent = item ? item.name : 'Unknown Equipment';

        const borrower = document.createElement('p');
        borrower.textContent = `Borrower: ${loan.borrowerName} (${loan.borrowerEmail})`;

        const dueDate = document.createElement('p');
        dueDate.textContent = `Due Date: ${loan.dueDate}`;

        card.append(heading, borrower, dueDate);
        const returnButton = document.createElement('button');
        returnButton.type = 'button';
        returnButton.className = 'btn return-button';
        returnButton.dataset.loanId = loan.id;
        returnButton.textContent = 'Return';
        card.appendChild(returnButton);

        container.appendChild(card);
    });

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

async function returnEquipment(event) {
    const button = event.target.closest('.return-button');

    if (!button) return;

    const loanId = button.dataset.loanId;

    try {
        await dataService.returnLoan(loanId);
        await renderEquipmentList();
        await renderActiveLoans();
    } catch (err) {
        console.error('Return failed:', err);

    }
}

function isOverdue(dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDate + 'T23:59:59');

    return today > due;
}