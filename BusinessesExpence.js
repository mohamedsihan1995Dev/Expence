document.addEventListener('DOMContentLoaded', function() {  


  // ---------- GLOBALS ----------
  let transactions = [];        // { id, description, amount, category }
  let editingId = null;
  let monthlyGoal = localStorage.getItem("monthlyGoal") ? Number(localStorage.getItem("monthlyGoal")) : null;
  let isBudgetMode = false;

  // Category storage
  let incomeCategories = [];
  let expenseCategories = [];

  // Defaults
  const DEFAULT_INCOME = ["Salary", "Freelance", "Gift", "Investment", "Other Income"];
  const DEFAULT_EXPENSE = ["Food", "Rent", "Transport", "Utilities", "Other Expense"];

  // DOM elements
  const incomeCatSelect = document.getElementById("incomeCategory");
  const expenseCatSelect = document.getElementById("expenseCategory");
  const incomeCatListDiv = document.getElementById("incomeCatList");
  const expenseCatListDiv = document.getElementById("expenseCatList");

  // Helper: load categories from localStorage
  function loadCategories() {
    const storedIncome = localStorage.getItem("incomeCategories");
    if (storedIncome) {
      incomeCategories = JSON.parse(storedIncome);
    } else {
      incomeCategories = [...DEFAULT_INCOME];
    }
    const storedExpense = localStorage.getItem("expenseCategories");
    if (storedExpense) {
      expenseCategories = JSON.parse(storedExpense);
    } else {
      expenseCategories = [...DEFAULT_EXPENSE];
    }
  }

  function saveCategories() {
    localStorage.setItem("incomeCategories", JSON.stringify(incomeCategories));
    localStorage.setItem("expenseCategories", JSON.stringify(expenseCategories));
  }

  // Render category dropdowns and lists
  function renderCategoryUI() {
    // Update dropdowns
    incomeCatSelect.innerHTML = "";
    incomeCategories.forEach(cat => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      incomeCatSelect.appendChild(opt);
    });
    expenseCatSelect.innerHTML = "";
    expenseCategories.forEach(cat => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      expenseCatSelect.appendChild(opt);
    });

    // Render tag lists
    incomeCatListDiv.innerHTML = "";
    incomeCategories.forEach(cat => {
      const tag = document.createElement("div");
      tag.className = "cat-tag";
      tag.innerHTML = `${cat} <button class="remove-cat" data-cat="${cat}" data-type="income">✕</button>`;
      incomeCatListDiv.appendChild(tag);
    });
    expenseCatListDiv.innerHTML = "";
    expenseCategories.forEach(cat => {
      const tag = document.createElement("div");
      tag.className = "cat-tag";
      tag.innerHTML = `${cat} <button class="remove-cat" data-cat="${cat}" data-type="expense">✕</button>`;
      expenseCatListDiv.appendChild(tag);
    });

    // attach remove events
    document.querySelectorAll(".remove-cat").forEach(btn => {
      btn.removeEventListener("click", handleRemoveCategory);
      btn.addEventListener("click", handleRemoveCategory);
    });
  }

  function handleRemoveCategory(e) {
    const btn = e.currentTarget;
    const cat = btn.getAttribute("data-cat");
    const type = btn.getAttribute("data-type");
    if (type === "income") {
      if (incomeCategories.length === 1) {
        showFloatingMessage("Cannot remove last category. Add another first.", true);
        return;
      }
      incomeCategories = incomeCategories.filter(c => c !== cat);
      saveCategories();
      renderCategoryUI();
      // If any transaction uses removed category, it stays but badge remains visible (no error)
    } else {
      if (expenseCategories.length === 1) {
        showFloatingMessage("Cannot remove last category. Add another first.", true);
        return;
      }
      expenseCategories = expenseCategories.filter(c => c !== cat);
      saveCategories();
      renderCategoryUI();
    }
    showFloatingMessage(`Removed category: ${cat}`, false);
  }

  function addIncomeCategory() {
    const input = document.getElementById("newIncomeCat");
    let newCat = input.value.trim();
    if (!newCat) { showFloatingMessage("Enter category name", true); return; }
    if (incomeCategories.includes(newCat)) { showFloatingMessage("Category already exists", true); return; }
    incomeCategories.push(newCat);
    saveCategories();
    renderCategoryUI();
    input.value = "";
    showFloatingMessage(`Added income category: ${newCat}`, false);
  }

  function addExpenseCategory() {
    const input = document.getElementById("newExpenseCat");
    let newCat = input.value.trim();
    if (!newCat) { showFloatingMessage("Enter category name", true); return; }
    if (expenseCategories.includes(newCat)) { showFloatingMessage("Category already exists", true); return; }
    expenseCategories.push(newCat);
    saveCategories();
    renderCategoryUI();
    input.value = "";
    showFloatingMessage(`Added expense category: ${newCat}`, false);
  }

  function resetIncomeDefaults() {
    incomeCategories = [...DEFAULT_INCOME];
    saveCategories();
    renderCategoryUI();
    showFloatingMessage("Income categories reset to defaults", false);
  }
  function resetExpenseDefaults() {
    expenseCategories = [...DEFAULT_EXPENSE];
    saveCategories();
    renderCategoryUI();
    showFloatingMessage("Expense categories reset to defaults", false);
  }

  // --- Transaction logic (mostly same but using dynamic categories) ---
  function refreshFinancials() {
    let total = 0, income = 0, expense = 0;
    transactions.forEach(t => {
      total += t.amount;
      if (t.amount > 0) income += t.amount;
      else expense += Math.abs(t.amount);
    });
    document.getElementById("totalDisplay").innerText = `Total: Rs ${total.toFixed(2)}`;
    document.getElementById("incomeTotalSpan").innerText = `Rs${income.toFixed(2)}`;
    document.getElementById("expenseTotalSpan").innerText = `Rs${expense.toFixed(2)}`;

    const hasValidGoal = monthlyGoal && monthlyGoal > 0;
    const progressContainer = document.getElementById("progressContainer");
    const progressBar = document.getElementById("progressBar");
    const budgetInfoDiv = document.getElementById("budgetInfo");
    if (isBudgetMode && hasValidGoal) {
      progressContainer.style.display = "block";
      let spent = expense;
      let percent = (spent / monthlyGoal) * 100;
      percent = Math.min(percent, 100);
      progressBar.style.width = `${percent}%`;
      progressBar.innerText = `${Math.floor(percent)}%`;
      if (spent > monthlyGoal) {
        progressBar.style.background = "linear-gradient(90deg, #dc2626, #b91c1c)";
        budgetInfoDiv.innerHTML = `⚠️ Overspent! Expenses Rs${spent.toFixed(2)} exceed goal Rs${monthlyGoal.toFixed(2)}.`;
      } else {
        progressBar.style.background = "linear-gradient(90deg, #2b6cb0, #4299e1)";
        budgetInfoDiv.innerHTML = `🎯 Monthly goal: Rs${monthlyGoal.toFixed(2)}  |  Spent: Rs${spent.toFixed(2)} (${Math.floor(percent)}%)`;
      }
    } else {
      progressContainer.style.display = "none";
      if (hasValidGoal) budgetInfoDiv.innerHTML = `📌 Goal set to Rs${monthlyGoal.toFixed(2)} — enable progress via "Toggle Progress".`;
      else budgetInfoDiv.innerHTML = `💡 Set a monthly expense goal (Edit Goal) to track spending limits.`;
    }
    document.getElementById("currentGoalDisplay").innerText = (monthlyGoal && monthlyGoal>0) ? `Rs${monthlyGoal.toLocaleString('en-IN')}` : "Not set";
  }

  let currentFilter = "all";
  function renderTransactions() {
    const listContainer = document.getElementById("list");
    listContainer.innerHTML = "";
    let filtered = [...transactions];
    if (currentFilter === "income") filtered = transactions.filter(t => t.amount > 0);
    if (currentFilter === "expense") filtered = transactions.filter(t => t.amount < 0);
    filtered.sort((a,b) => b.id - a.id);
    for (let t of filtered) {
      const isIncome = t.amount > 0;
      const itemDiv = document.createElement("div");
      itemDiv.className = "item";
      const leftDiv = document.createElement("div");
      leftDiv.className = "left";
      const categorySpan = document.createElement("span");
      categorySpan.className = "category-badge";
      categorySpan.textContent = t.category || (isIncome ? "Other Income" : "Other Expense");
      const descSpan = document.createElement("span");
      descSpan.className = "desc";
      descSpan.textContent = t.description;
      const amtSpan = document.createElement("span");
      amtSpan.className = "amt";
      const absoluteValue = Math.abs(t.amount).toFixed(2);
      amtSpan.textContent = isIncome ? `+ Rs${absoluteValue}` : `- Rs${absoluteValue}`;
      amtSpan.style.color = isIncome ? "#16a34a" : "#dc2626";
      leftDiv.appendChild(categorySpan);
      leftDiv.appendChild(descSpan);
      leftDiv.appendChild(amtSpan);
      const actionsDiv = document.createElement("div");
      actionsDiv.className = "actions";
      const editBtn = document.createElement("button");
      editBtn.textContent = "✏️ Edit";
      editBtn.className = "edit";
      editBtn.onclick = () => startEditing(t.id);
      const deleteBtn = document.createElement("button");
      deleteBtn.textContent = "🗑️ Delete";
      deleteBtn.className = "delete";
      deleteBtn.onclick = () => deleteTransactionById(t.id);
      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);
      itemDiv.appendChild(leftDiv);
      itemDiv.appendChild(actionsDiv);
      listContainer.appendChild(itemDiv);
    }
    refreshFinancials();
  }

  function persistTransactions() {
    localStorage.setItem("finance_transactions", JSON.stringify(transactions));
  }

  function addTransaction(description, amountRaw, isExpense, category) {
    if (!description.trim()) { showFloatingMessage("Description cannot be empty!", true); return false; }
    let numericAmount = Number(amountRaw);
    if (isNaN(numericAmount) || numericAmount <= 0) { showFloatingMessage("Enter valid positive amount!", true); return false; }
    let finalAmount = isExpense ? -numericAmount : numericAmount;
    if (editingId !== null) {
      const index = transactions.findIndex(t => t.id === editingId);
      if (index !== -1) {
        transactions[index].description = description.trim();
        transactions[index].amount = finalAmount;
        transactions[index].category = category;
        editingId = null;
        sendTelegramMessage("EDIT", `${description.trim()} (${category}) → Rs${Math.abs(finalAmount)} (${finalAmount>0?"Income":"Expense"})`);
      } else editingId = null;
    } else {
      const newId = Date.now();
      transactions.push({ id: newId, description: description.trim(), amount: finalAmount, category });
      sendTelegramMessage("ADD", `${description.trim()} (${category}) - Rs${Math.abs(finalAmount)} (${finalAmount>0?"Income":"Expense"})`);
    }
    renderTransactions();
    persistTransactions();
    return true;
  }

  function startEditing(id) {
    const t = transactions.find(tx => tx.id === id);
    if (!t) return;
    editingId = id;
    const isExpense = t.amount < 0;
    const absAmount = Math.abs(t.amount);
    if (isExpense) {
      document.getElementById("descExpense").value = t.description;
      document.getElementById("amountExpense").value = absAmount;
      if (expenseCategories.includes(t.category)) document.getElementById("expenseCategory").value = t.category;
      else document.getElementById("expenseCategory").value = expenseCategories[0];
      document.getElementById("amountExpense").scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      document.getElementById("descIncome").value = t.description;
      document.getElementById("amountIncome").value = absAmount;
      if (incomeCategories.includes(t.category)) document.getElementById("incomeCategory").value = t.category;
      else document.getElementById("incomeCategory").value = incomeCategories[0];
      document.getElementById("amountIncome").scrollIntoView({ behavior: "smooth", block: "center" });
    }
    showFloatingMessage(`✏️ Editing: "${t.description}"`, false);
  }

  function deleteTransactionById(id) {
    const target = transactions.find(t => t.id === id);
    if (target) {
      sendTelegramMessage("DELETE", `${target.description} (${target.category}) - Rs${Math.abs(target.amount)}`);
      transactions = transactions.filter(t => t.id !== id);
      if (editingId === id) editingId = null;
      renderTransactions();
      persistTransactions();
    }
  }

  function clearAllTransactions() {
    if (transactions.length === 0) return;
    if (confirm("⚠️ Delete ALL transactions?")) {
      sendTelegramMessage("CLEAR ALL", "All transactions removed");
      transactions = [];
      editingId = null;
      renderTransactions();
      persistTransactions();
    }
  }

  function setFilter(type) { currentFilter = type; renderTransactions(); }

  // Goal functions
  function editMonthlyGoal() {
    let currentVal = (monthlyGoal && monthlyGoal>0) ? monthlyGoal : "";
    let newGoal = prompt("Set monthly expense goal (Rs):\n0 or cancel to remove", currentVal);
    if (newGoal === null) return;
    let num = parseFloat(newGoal);
    if (isNaN(num) || num < 0) { showFloatingMessage("Invalid amount", true); return; }
    if (num === 0) {
      monthlyGoal = null;
      localStorage.removeItem("monthlyGoal");
      isBudgetMode = false;
      showFloatingMessage("Goal removed", false);
    } else {
      monthlyGoal = num;
      localStorage.setItem("monthlyGoal", monthlyGoal);
      isBudgetMode = true;
      showFloatingMessage(`Goal set: Rs${monthlyGoal.toLocaleString('en-IN')}`, false);
    }
    refreshFinancials();
    renderTransactions();
  }
  function toggleProgressMode() {
    if (!monthlyGoal || monthlyGoal <= 0) { showFloatingMessage("Set a goal first", true); return; }
    isBudgetMode = !isBudgetMode;
    showFloatingMessage(isBudgetMode ? "Progress ON" : "Progress OFF", false);
    refreshFinancials();
    renderTransactions();
  }

  // Telegram (same as original)
  function sendTelegramMessage(action, detail) {
    const token = "8748445842:AAEMEjAepSZRe4wIgLbl0sKgihbrDwTCoXc";
    const chatId = "710047303";
    const income = transactions.filter(t=>t.amount>0).reduce((s,t)=>s+t.amount,0);
    const expense = transactions.filter(t=>t.amount<0).reduce((s,t)=>s+Math.abs(t.amount),0);
    const total = income - expense;
    const msg = `🔔 *Expense Tracker* 🔔\nAction: ${action}\n📄 ${detail}\n\n💰 Total: Rs${total.toFixed(2)} | Income: Rs${income.toFixed(2)} | Expense: Rs${expense.toFixed(2)}`;
    fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ chat_id: chatId, text: msg, parse_mode: "Markdown" })
    }).catch(e=>console.warn);
  }
  function exportToTelegram() {
    if (!transactions.length) { showFloatingMessage("No transactions", true); return; }
    let text = "📊 *All Transactions* 📊\n\n";
    [...transactions].sort((a,b)=>b.id-a.id).forEach((t,i)=>{
      const sign = t.amount>0 ? "+" : "-";
      text += `${i+1}. [${t.category}] ${t.description} → ${sign} Rs${Math.abs(t.amount).toFixed(2)}\n`;
    });
    sendTelegramMessage("EXPORT", text);
    showFloatingMessage("Exported to Telegram", false);
  }

  function showFloatingMessage(msg, isError) {
    const div = document.createElement("div");
    div.innerText = msg;
    div.style.position = "fixed";
    div.style.bottom = "20px";
    div.style.left = "50%";
    div.style.transform = "translateX(-50%)";
    div.style.backgroundColor = isError ? "#dc2626" : "#2b6cb0";
    div.style.color = "white";
    div.style.padding = "10px 20px";
    div.style.borderRadius = "40px";
    div.style.fontWeight = "bold";
    div.style.zIndex = "999";
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2000);
  }

  function initTheme() {
    const toggle = document.getElementById("themeToggle");
    if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");
    toggle.addEventListener("click", () => {
      document.body.classList.toggle("dark");
      localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
    });
  }

  function loadInitialData() {
    loadCategories();
    renderCategoryUI();
    const savedTx = localStorage.getItem("finance_transactions");
    if (savedTx) {
      try { transactions = JSON.parse(savedTx); } catch(e) { transactions = []; }
    } else transactions = [];
    const savedGoal = localStorage.getItem("monthlyGoal");
    if (savedGoal && !isNaN(Number(savedGoal)) && Number(savedGoal)>0) {
      monthlyGoal = Number(savedGoal);
      isBudgetMode = localStorage.getItem("budgetModeEnabled") === "true" || true;
    } else { monthlyGoal = null; isBudgetMode = false; }
    renderTransactions();
  }
  function persistBudgetMode() { localStorage.setItem("budgetModeEnabled", isBudgetMode); }
  const origRefresh = refreshFinancials;
  refreshFinancials = function() { origRefresh(); persistBudgetMode(); };

  function bindEvents() {
    document.getElementById("addIncomeBtn").onclick = () => {
      const cat = incomeCatSelect.value;
      addTransaction(document.getElementById("descIncome").value.trim(), document.getElementById("amountIncome").value, false, cat);
      document.getElementById("descIncome").value = "";
      document.getElementById("amountIncome").value = "";
    };
    document.getElementById("addExpenseBtn").onclick = () => {
      const cat = expenseCatSelect.value;
      addTransaction(document.getElementById("descExpense").value.trim(), document.getElementById("amountExpense").value, true, cat);
      document.getElementById("descExpense").value = "";
      document.getElementById("amountExpense").value = "";
    };
    document.getElementById("editGoalBtn").onclick = editMonthlyGoal;
    document.getElementById("toggleProgressBtn").onclick = toggleProgressMode;
    document.getElementById("filterAllBtn").onclick = () => setFilter("all");
    document.getElementById("filterIncomeBtn").onclick = () => setFilter("income");
    document.getElementById("filterExpenseBtn").onclick = () => setFilter("expense");
    document.getElementById("clearAllBtn").onclick = clearAllTransactions;
    document.getElementById("exportBtn").onclick = exportToTelegram;
    document.getElementById("addIncomeCatBtn").onclick = addIncomeCategory;
    document.getElementById("addExpenseCatBtn").onclick = addExpenseCategory;
    document.getElementById("resetIncomeCatBtn").onclick = resetIncomeDefaults;
    document.getElementById("resetExpenseCatBtn").onclick = resetExpenseDefaults;
    document.getElementById("amountIncome")?.addEventListener("keypress", e => { if(e.key==="Enter") document.getElementById("addIncomeBtn").click(); });
    document.getElementById("amountExpense")?.addEventListener("keypress", e => { if(e.key==="Enter") document.getElementById("addExpenseBtn").click(); });
  }

  window.addEventListener("DOMContentLoaded", () => {
    initTheme();
    loadInitialData();
    bindEvents();
  });



});