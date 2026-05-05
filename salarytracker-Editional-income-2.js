
  // Global variables declaration
  let editingItem = null;
  let currentSalary = 0;
  let progressMode = "salary";

  // Function to get stored expenses from localStorage
  function getStoredExpenses() {
    const stored = localStorage.getItem("expenses");
    if (stored) {
      return JSON.parse(stored);
    } else {
      return [];
    }
  }

  // Function to save expenses array to localStorage
  function saveExpensesToLocal(expensesArray) {
    localStorage.setItem("expenses", JSON.stringify(expensesArray));
  }

  // Function to sync DOM data to localStorage
  function syncLocalFromDOM() {
    const rows = document.querySelectorAll("#list .item");
    const data = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const descText = row.querySelector(".desc").textContent;
      const amtText = row.querySelector(".amt").textContent;
      
      data.push({
        desc: descText,
        amt: amtText
      });
    }
    
    localStorage.setItem("expenses", JSON.stringify(data));
  }

  // Function to calculate all financial totals
  function calculateTotals() {
    const rows = document.querySelectorAll("#list .item");
    let totalExpenseAbs = 0;
    let totalIncome = 0;
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const amtText = row.querySelector(".amt").textContent;
      let amountVal = Number(amtText);
      
      if (isNaN(amountVal)) {
        amountVal = 0;
      }
      
      if (amountVal < 0) {
        totalExpenseAbs = totalExpenseAbs + Math.abs(amountVal);
      } else {
        totalIncome = totalIncome + amountVal;
      }
    }
    
    let balance = currentSalary + totalIncome - totalExpenseAbs;
    
    return {
      totalExpenseAbs: totalExpenseAbs,
      totalIncome: totalIncome,
      balance: balance
    };
  }

  // Function to check if adding expense will exceed balance
  function willExpenseExceedBalance(expenseAmount) {
    const totals = calculateTotals();
    const currentBalance = totals.balance;
    
    // Check if this is an expense (negative amount) and if it will make balance negative
    if (expenseAmount < 0) {
      const newBalance = currentBalance + expenseAmount;
      if (newBalance < 0) {
        return true;
      }
    }
    return false;
  }

  // Function to show warning alert
  function showOverspendingWarning() {
    const warningMessage = "⚠️ WARNING! ⚠️\n\nYou are about to spend more than your available balance!\nYour expenses will exceed your total income + salary.\n\nAre you sure you want to continue?\n\nRemember: Living beyond your means can lead to financial difficulties!";
    
    return confirm(warningMessage);
  }

  // Function to visually highlight the balance (optional visual feedback)
  function highlightBalanceWarning() {
    const totalElement = document.getElementById("totalDisplay");
    totalElement.classList.add("warning-alert");
    
    setTimeout(function() {
      totalElement.classList.remove("warning-alert");
    }, 1000);
  }

  // Function to update balance display and progress bar
  function refreshTotalsAndProgress() {
    const totals = calculateTotals();
    const totalExpenseAbs = totals.totalExpenseAbs;
    const totalIncome = totals.totalIncome;
    const balance = totals.balance;
    
    const totalElement = document.getElementById("totalDisplay");
    const progressBar = document.getElementById("progressBar");
    const infoDiv = document.getElementById("progressInfo");
    const modeLabel = document.getElementById("modeLabel");
    const toggleBtn = document.getElementById("toggleProgressMode");
    
    // Update balance display - show dash if no salary set and no transactions
    if (currentSalary === 0 && totalExpenseAbs === 0 && totalIncome === 0) {
      totalElement.innerHTML = "💰 Balance: —";
    } else {
      // Add color indication for negative balance
      if (balance < 0) {
        totalElement.innerHTML = "💰 Balance: -Rs" + Math.abs(balance).toLocaleString('en-IN');
        totalElement.style.color = "#dc2626";
      } else {
        totalElement.innerHTML = "💰 Balance: Rs" + balance.toLocaleString('en-IN');
        totalElement.style.color = "";
      }
    }
    
    let percentSpent = 0;
    
    // Calculate percentage based on selected mode
    if (progressMode === "salary") {
      // Mode 1: Only Salary vs Expense
      if (currentSalary > 0) {
        percentSpent = (totalExpenseAbs / currentSalary) * 100;
      } else {
        percentSpent = 0;
      }
    } else {
      // Mode 2: Total Budget (Salary + Total Income) vs Expense
      const denominator = currentSalary + totalIncome;
      if (denominator > 0) {
        percentSpent = (totalExpenseAbs / denominator) * 100;
      } else {
        percentSpent = 0;
      }
    }
    
    // Clamp percentage between 0 and 100
    if (percentSpent > 100) {
      percentSpent = 100;
    }
    if (percentSpent < 0) {
      percentSpent = 0;
    }
    
    const roundedPercent = Math.round(percentSpent);
    
    // Update progress bar width and text
    progressBar.style.width = percentSpent + "%";
    progressBar.textContent = roundedPercent + "%";
    
    // Update info text based on mode
    if (progressMode === "salary") {
      if (currentSalary > 0) {
        infoDiv.innerHTML = "📊 Mode: Salary Only | Spent Rs" + totalExpenseAbs.toLocaleString('en-IN') + " out of Rs" + currentSalary.toLocaleString('en-IN') + " salary → " + roundedPercent + "%";
      } else {
        infoDiv.innerHTML = "📊 Mode: Salary Only | Please set your salary to see progress percentage";
      }
      
      if (totalIncome > 0 && currentSalary > 0) {
        infoDiv.innerHTML = infoDiv.innerHTML + "<br>💡 Extra Income: Rs" + totalIncome.toLocaleString('en-IN') + " (not affecting progress bar)";
      }
    } else {
      const totalBudget = currentSalary + totalIncome;
      if (totalBudget > 0) {
        infoDiv.innerHTML = "📊 Mode: Total Budget | Spent Rs" + totalExpenseAbs.toLocaleString('en-IN') + " out of Rs" + totalBudget.toLocaleString('en-IN') + " total available → " + roundedPercent + "%";
      } else {
        infoDiv.innerHTML = "📊 Mode: Total Budget | Add salary or income to see progress percentage";
      }
    }
    
    // Change progress bar color based on percentage
    if (percentSpent >= 100) {
      progressBar.style.background = "linear-gradient(90deg, #dc2626, #b91c1c)";
    } else {
      progressBar.style.background = "linear-gradient(90deg, #2b6cb0, #4299e1)";
    }
    
    // Update mode badge and button text
    if (progressMode === "salary") {
      modeLabel.innerHTML = "📊 Mode: Salary Only";
      toggleBtn.innerHTML = "🔄 Switch to Total Budget";
    } else {
      modeLabel.innerHTML = "📊 Mode: Total Budget (Salary + All Income)";
      toggleBtn.innerHTML = "🔄 Switch to Salary Only";
    }
  }
  
  // Function to toggle between progress calculation modes
  function toggleProgressMode() {
    if (progressMode === "salary") {
      progressMode = "total";
    } else {
      progressMode = "salary";
    }
    
    localStorage.setItem("progressMode", progressMode);
    refreshTotalsAndProgress();
  }
  
  // Function to add a new row to the DOM
  function addRowToDOM(desc, amt) {
    const itemDiv = document.createElement("div");
    itemDiv.className = "item";
    const amountNum = Number(amt);
    
    itemDiv.innerHTML = `
      <div class="left">
        <span class="desc">${escapeHtml(desc)}</span>
        <span class="amt">${amountNum}</span>
      </div>
      <div class="actions">
        <button class="edit">✏️ Edit</button>
        <button class="delete">🗑️ Delete</button>
      </div>
    `;
    
    document.getElementById("list").appendChild(itemDiv);
  }
  
  // Function to escape HTML special characters
  function escapeHtml(str) {
    if (!str) {
      return '';
    }
    
    return str.replace(/[&<>]/g, function(m) {
      if (m === '&') return '&amp;';
      if (m === '<') return '&lt;';
      if (m === '>') return '&gt;';
      return m;
    });
  }
  
  // Function to add or update an entry with overspending warning
  function addOrUpdateEntry() {
    const descInput = document.getElementById("description").value.trim();
    const amountInput = document.getElementById("amount").value;
    
    if (descInput === "") {
      alert("Please enter description");
      return;
    }
    
    if (amountInput === "" || isNaN(Number(amountInput))) {
      alert("Please enter valid amount");
      return;
    }
    
    const amountVal = Number(amountInput);
    
    // Check if this is an expense that will exceed balance
    if (amountVal < 0) {
      // Calculate what the balance would be after adding this expense
      const totals = calculateTotals();
      const currentBalance = totals.balance;
      const newBalance = currentBalance + amountVal;
      
      // If adding this expense would make balance negative
      if (newBalance < 0) {
        // Show warning and ask for confirmation
        const userConfirmed = showOverspendingWarning();
        
        if (!userConfirmed) {
          // User cancelled the operation
          highlightBalanceWarning();
          return;
        }
      }
    }
    
    // Proceed with adding or editing the entry
    if (editingItem !== null) {
      // For editing, we need to handle differently - check if the edit would cause overspending
      const oldAmountText = editingItem.querySelector(".amt").textContent;
      const oldAmount = Number(oldAmountText);
      
      // Simulate removal of old amount and addition of new amount
      const totals = calculateTotals();
      let currentBalance = totals.balance;
      
      // Remove old amount effect
      if (oldAmount < 0) {
        currentBalance = currentBalance - oldAmount; // Adding back the expense (since oldAmount is negative)
      } else {
        currentBalance = currentBalance - oldAmount; // Removing income
      }
      
      // Apply new amount effect
      let newBalance = currentBalance + amountVal;
      
      if (amountVal < 0 && newBalance < 0) {
        const userConfirmed = showOverspendingWarning();
        if (!userConfirmed) {
          highlightBalanceWarning();
          return;
        }
      }
      
      // Update existing entry
      const descSpan = editingItem.querySelector(".desc");
      const amtSpan = editingItem.querySelector(".amt");
      
      descSpan.textContent = descInput;
      amtSpan.textContent = amountVal;
      
      editingItem = null;
      
      syncLocalFromDOM();
      refreshTotalsAndProgress();
    } else {
      // Add new entry
      addRowToDOM(descInput, amountVal);
      syncLocalFromDOM();
      refreshTotalsAndProgress();
    }
    
    // Clear input fields
    document.getElementById("description").value = "";
    document.getElementById("amount").value = "";
  }
  
  // Function to handle edit and delete actions
  function handleListActions(event) {
    const target = event.target;
    const item = target.closest(".item");
    
    if (item === null) {
      return;
    }
    
    // Handle delete button click
    if (target.classList.contains("delete")) {
      item.remove();
      syncLocalFromDOM();
      refreshTotalsAndProgress();
      
      if (editingItem === item) {
        editingItem = null;
      }
      return;
    }
    
    // Handle edit button click
    if (target.classList.contains("edit")) {
      const descSpan = item.querySelector(".desc");
      const amtSpan = item.querySelector(".amt");
      
      const currentDesc = descSpan.textContent;
      const currentAmt = amtSpan.textContent;
      
      document.getElementById("description").value = currentDesc;
      document.getElementById("amount").value = currentAmt;
      
      editingItem = item;
      document.getElementById("description").focus();
    }
  }
  
  // Function to filter items by type
  function filterItems(type) {
    const rows = document.querySelectorAll("#list .item");
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const amtSpan = row.querySelector(".amt");
      let amountVal = Number(amtSpan.textContent);
      
      if (type === "all") {
        row.style.display = "flex";
      } else if (type === "income") {
        if (amountVal > 0) {
          row.style.display = "flex";
        } else {
          row.style.display = "none";
        }
      } else if (type === "expense") {
        if (amountVal < 0) {
          row.style.display = "flex";
        } else {
          row.style.display = "none";
        }
      }
    }
  }
  
  // Function to clear all entries and reset everything
  function clearAllEntries() {
    const confirmMessage = confirm("⚠️ Delete ALL transactions? This will also clear your salary. This cannot be undone.");
    
    if (confirmMessage) {
      // Clear the list container
      document.getElementById("list").innerHTML = "";
      
      // Clear salary input field
      document.getElementById("amountSalary").value = "";
      
      // Reset global variables
      currentSalary = 0;
      editingItem = null;
      
      // Clear description and amount input fields
      document.getElementById("description").value = "";
      document.getElementById("amount").value = "";
      
      // Remove expenses from localStorage
      localStorage.removeItem("expenses");
      
      // Remove salary from localStorage
      localStorage.removeItem("salary");
      
      // Reset progress mode to default (salary only)
      progressMode = "salary";
      localStorage.setItem("progressMode", "salary");
      
      // Update the display
      refreshTotalsAndProgress();
    }
  }
  
  // Function to update salary
  function updateSalary() {
    const rawSalary = document.getElementById("amountSalary").value;
    let newSalary = Number(rawSalary);
    
    if (isNaN(newSalary)) {
      newSalary = 0;
    }
    
    currentSalary = newSalary;
    localStorage.setItem("salary", currentSalary);
    
    // Clear the salary input field if value is 0
    if (currentSalary === 0) {
      document.getElementById("amountSalary").value = "";
    } else {
      document.getElementById("amountSalary").value = currentSalary;
    }
    
    refreshTotalsAndProgress();
  }
  
  // Function to load initial data from localStorage
  function loadInitialData() {
    // Load saved progress mode
    const savedMode = localStorage.getItem("progressMode");
    if (savedMode !== null) {
      progressMode = savedMode;
    } else {
      progressMode = "salary";
    }
    
    // Load saved salary
    const savedSalary = localStorage.getItem("salary");
    if (savedSalary !== null && !isNaN(Number(savedSalary))) {
      currentSalary = Number(savedSalary);
      if (currentSalary !== 0) {
        document.getElementById("amountSalary").value = currentSalary;
      } else {
        document.getElementById("amountSalary").value = "";
      }
    } else {
      currentSalary = 0;
      document.getElementById("amountSalary").value = "";
    }
    
    // Load saved expenses
    const savedExpenses = getStoredExpenses();
    for (let i = 0; i < savedExpenses.length; i++) {
      const expense = savedExpenses[i];
      addRowToDOM(expense.desc, expense.amt);
    }
    
    refreshTotalsAndProgress();
  }
  
  // Function to highlight balance warning
  function highlightBalanceWarning() {
    const totalElement = document.getElementById("totalDisplay");
    totalElement.classList.add("warning-alert");
    
    setTimeout(function() {
      totalElement.classList.remove("warning-alert");
    }, 1000);
  }
  
  // Function to attach all event listeners
  function attachEvents() {
    const salaryUpdateBtn = document.getElementById("salaryUpdateBtn");
    salaryUpdateBtn.addEventListener("click", updateSalary);
    
    const addEntryBtn = document.getElementById("addEntryBtn");
    addEntryBtn.addEventListener("click", addOrUpdateEntry);
    
    const clearBtn = document.getElementById("clearBtn");
    clearBtn.addEventListener("click", clearAllEntries);
    
    const toggleModeBtn = document.getElementById("toggleProgressMode");
    toggleModeBtn.addEventListener("click", toggleProgressMode);
    
    const listContainer = document.getElementById("list");
    listContainer.addEventListener("click", handleListActions);
    
    const filterAllBtn = document.getElementById("filterAll");
    filterAllBtn.addEventListener("click", function() {
      filterItems("all");
    });
    
    const filterIncomeBtn = document.getElementById("filterIncome");
    filterIncomeBtn.addEventListener("click", function() {
      filterItems("income");
    });
    
    const filterExpenseBtn = document.getElementById("filterExpense");
    filterExpenseBtn.addEventListener("click", function() {
      filterItems("expense");
    });
    
    // Add keyboard event listeners for Enter key
    const amountInput = document.getElementById("amount");
    amountInput.addEventListener("keypress", function(event) {
      if (event.key === "Enter") {
        event.preventDefault();
        addOrUpdateEntry();
      }
    });
    
    const descInput = document.getElementById("description");
    descInput.addEventListener("keypress", function(event) {
      if (event.key === "Enter") {
        event.preventDefault();
        addOrUpdateEntry();
      }
    });
    
    const salaryInput = document.getElementById("amountSalary");
    salaryInput.addEventListener("keypress", function(event) {
      if (event.key === "Enter") {
        event.preventDefault();
        updateSalary();
      }
    });
  }
  
  // Function to initialize theme
  function initTheme() {
    const toggle = document.getElementById("themeToggle");
    const isDark = localStorage.getItem("theme") === "dark";
    
    if (isDark) {
      document.body.classList.add("dark");
      toggle.textContent = "☀️ Light Mode";
    } else {
      toggle.textContent = "🌙 Dark Mode";
    }
    
    toggle.addEventListener("click", function() {
      document.body.classList.toggle("dark");
      const darkActive = document.body.classList.contains("dark");
      
      if (darkActive) {
        localStorage.setItem("theme", "dark");
        toggle.textContent = "☀️ Light Mode";
      } else {
        localStorage.setItem("theme", "light");
        toggle.textContent = "🌙 Dark Mode";
      }
    });
  }
  
  // Initialize everything when page loads
  window.addEventListener("DOMContentLoaded", function() {
    initTheme();
    loadInitialData();
    attachEvents();
  });