import React, { useState, useEffect, createContext, useContext } from 'react';
import axios from 'axios';
import { PlusCircle, TrendingUp, Target, Calendar, Tag, Trash2, Edit2, Save, X, DollarSign, PieChart, ArrowUpRight, ArrowDownRight, AlertCircle, BarChart3, LogOut, Activity } from 'lucide-react';
import './App.css';
import AdvancedAnalytics from './AdvancedAnalytics';
import DataManagement from './DataManagement';
import ProjectionsScore from './ProjectionsScore';





// Configuração do axios
const api = axios.create({
  baseURL: 'http://localhost:8000',
});

// Interceptor para adicionar token em todas as requisições
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Context para autenticação
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await api.get('/users/me');
      setUser(response.data);
    } catch (error) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);
    const response = await api.post('/token', formData);
    const newToken = response.data.access_token;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    await fetchUser();
  };

  const register = async (name, email, password) => {
    await api.post('/register', { name, email, password });
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// Componente de Login/Registro
const AuthScreen = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.name, formData.email, formData.password);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao autenticar. Verifique seus dados.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="bg-blue-600 text-white p-4 rounded-full inline-block mb-4">
            <DollarSign size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">FinanceControl Pro</h1>
          <p className="text-gray-600 mt-2">Sua Central de Inteligência Financeira</p>
        </div>

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2 rounded-lg font-semibold transition ${
              isLogin ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2 rounded-lg font-semibold transition ${
              !isLogin ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            Registro
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required={!isLogin}
                placeholder="Seu nome completo"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processando...' : isLogin ? 'Entrar' : 'Criar Conta'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          {isLogin ? (
            <p>
              Não tem uma conta?{' '}
              <button onClick={() => setIsLogin(false)} className="text-blue-600 font-semibold hover:underline">
                Registre-se
              </button>
            </p>
          ) : (
            <p>
              Já tem uma conta?{' '}
              <button onClick={() => setIsLogin(true)} className="text-blue-600 font-semibold hover:underline">
                Faça login
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// Componente Principal
const FinanceApp = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  // Estados de dados
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);
  const [debts, setDebts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  // Estados de modais
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [showDebtForm, setShowDebtForm] = useState(false);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Form states
  const [transactionForm, setTransactionForm] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: '',
    type: 'expense',
    category_id: '',
    account_id: '',
    tags: '',
    notes: ''
  });

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    type: 'expense',
    color: '#3b82f6',
    icon: '📦'
  });

  const [goalForm, setGoalForm] = useState({
    name: '',
    target: '',
    current: 0,
    deadline: '',
    priority: 'medium'
  });

  const [debtForm, setDebtForm] = useState({
    name: '',
    total: '',
    paid: 0,
    installments: '',
    current_installment: 0,
    monthly_payment: '',
    end_date: ''
  });

  const [accountForm, setAccountForm] = useState({
    name: '',
    balance: 0,
    type: 'checking'
  });

  // Fetch data
  useEffect(() => {
    if (user) {
      fetchAllData();
    }
  }, [user]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [transRes, catRes, goalRes, debtRes, accRes, analyticsRes] = await Promise.all([
        api.get('/transactions/'),
        api.get('/categories/'),
        api.get('/goals/'),
        api.get('/debts/'),
        api.get('/accounts/'),
        api.get('/analytics/summary')
      ]);

      setTransactions(transRes.data);
      setCategories(catRes.data);
      setGoals(goalRes.data);
      setDebts(debtRes.data);
      setAccounts(accRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      alert('Erro ao carregar dados. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // CRUD Transactions
  const handleSaveTransaction = async () => {
    try {
      const data = {
        ...transactionForm,
        amount: parseFloat(transactionForm.amount),
        category_id: transactionForm.category_id ? parseInt(transactionForm.category_id) : null,
        account_id: transactionForm.account_id ? parseInt(transactionForm.account_id) : null,
      };

      if (editingItem) {
        await api.put(`/transactions/${editingItem.id}`, data);
      } else {
        await api.post('/transactions/', data);
      }

      await fetchAllData();
      closeTransactionForm();
    } catch (error) {
      alert('Erro ao salvar transação: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm('Deseja realmente excluir esta transação?')) {
      try {
        await api.delete(`/transactions/${id}`);
        await fetchAllData();
      } catch (error) {
        alert('Erro ao excluir transação');
      }
    }
  };

  const editTransaction = (transaction) => {
    setEditingItem(transaction);
    setTransactionForm({
      date: transaction.date,
      description: transaction.description,
      amount: Math.abs(transaction.amount).toString(),
      type: transaction.type,
      category_id: transaction.category_id || '',
      account_id: transaction.account_id || '',
      tags: transaction.tags || '',
      notes: transaction.notes || ''
    });
    setShowTransactionForm(true);
  };

  const closeTransactionForm = () => {
    setShowTransactionForm(false);
    setEditingItem(null);
    setTransactionForm({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: '',
      type: 'expense',
      category_id: '',
      account_id: '',
      tags: '',
      notes: ''
    });
  };

  // CRUD Categories
  const handleSaveCategory = async () => {
    try {
      if (editingItem) {
        await api.put(`/categories/${editingItem.id}`, categoryForm);
      } else {
        await api.post('/categories/', categoryForm);
      }
      await fetchAllData();
      closeCategoryForm();
    } catch (error) {
      alert('Erro ao salvar categoria');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm('Deseja realmente excluir esta categoria?')) {
      try {
        await api.delete(`/categories/${id}`);
        await fetchAllData();
      } catch (error) {
        alert('Erro ao excluir categoria');
      }
    }
  };

  const editCategory = (category) => {
    setEditingItem(category);
    setCategoryForm(category);
    setShowCategoryForm(true);
  };

  const closeCategoryForm = () => {
    setShowCategoryForm(false);
    setEditingItem(null);
    setCategoryForm({ name: '', type: 'expense', color: '#3b82f6', icon: '📦' });
  };

  // CRUD Goals
  const handleSaveGoal = async () => {
    try {
      const data = {
        ...goalForm,
        target: parseFloat(goalForm.target),
        current: parseFloat(goalForm.current) || 0,
      };

      if (editingItem) {
        await api.put(`/goals/${editingItem.id}`, data);
      } else {
        await api.post('/goals/', data);
      }
      await fetchAllData();
      closeGoalForm();
    } catch (error) {
      alert('Erro ao salvar meta');
    }
  };

  const handleDeleteGoal = async (id) => {
    if (window.confirm('Deseja realmente excluir esta meta?')) {
      try {
        await api.delete(`/goals/${id}`);
        await fetchAllData();
      } catch (error) {
        alert('Erro ao excluir meta');
      }
    }
  };

  const editGoal = (goal) => {
    setEditingItem(goal);
    setGoalForm(goal);
    setShowGoalForm(true);
  };

  const closeGoalForm = () => {
    setShowGoalForm(false);
    setEditingItem(null);
    setGoalForm({ name: '', target: '', current: 0, deadline: '', priority: 'medium' });
  };

  // CRUD Debts
  const handleSaveDebt = async () => {
    try {
      const data = {
        ...debtForm,
        total: parseFloat(debtForm.total),
        paid: parseFloat(debtForm.paid) || 0,
        installments: parseInt(debtForm.installments),
        current_installment: parseInt(debtForm.current_installment) || 0,
        monthly_payment: parseFloat(debtForm.monthly_payment),
      };

      if (editingItem) {
        await api.put(`/debts/${editingItem.id}`, data);
      } else {
        await api.post('/debts/', data);
      }
      await fetchAllData();
      closeDebtForm();
    } catch (error) {
      alert('Erro ao salvar dívida');
    }
  };

  const handleDeleteDebt = async (id) => {
    if (window.confirm('Deseja realmente excluir esta dívida?')) {
      try {
        await api.delete(`/debts/${id}`);
        await fetchAllData();
      } catch (error) {
        alert('Erro ao excluir dívida');
      }
    }
  };

  const editDebt = (debt) => {
    setEditingItem(debt);
    setDebtForm(debt);
    setShowDebtForm(true);
  };

  const closeDebtForm = () => {
    setShowDebtForm(false);
    setEditingItem(null);
    setDebtForm({ name: '', total: '', paid: 0, installments: '', current_installment: 0, monthly_payment: '', end_date: '' });
  };

  // CRUD Accounts
  const handleSaveAccount = async () => {
    try {
      const data = {
        ...accountForm,
        balance: parseFloat(accountForm.balance) || 0,
      };

      if (editingItem) {
        await api.put(`/accounts/${editingItem.id}`, data);
      } else {
        await api.post('/accounts/', data);
      }
      await fetchAllData();
      closeAccountForm();
    } catch (error) {
      alert('Erro ao salvar conta');
    }
  };

  const handleDeleteAccount = async (id) => {
    if (window.confirm('Deseja realmente excluir esta conta?')) {
      try {
        await api.delete(`/accounts/${id}`);
        await fetchAllData();
      } catch (error) {
        alert('Erro ao excluir conta');
      }
    }
  };

  const editAccount = (account) => {
    setEditingItem(account);
    setAccountForm(account);
    setShowAccountForm(true);
  };

  const closeAccountForm = () => {
    setShowAccountForm(false);
    setEditingItem(null);
    setAccountForm({ name: '', balance: 0, type: 'checking' });
  };

  // Modal Component
  const Modal = ({ show, onClose, title, children }) => {
    if (!show) return null;
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center p-6 border-b">
            <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X size={24} />
            </button>
          </div>
          <div className="p-6">{children}</div>
        </div>
      </div>
    );
  };

  // Dashboard Render
  const renderDashboard = () => {
    if (!analytics) return <div className="text-center py-12">Carregando...</div>;

    return (
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-green-100">Receitas do Mês</span>
              <ArrowUpRight size={20} />
            </div>
            <div className="text-3xl font-bold">R$ {analytics.total_income.toFixed(2)}</div>
          </div>

          <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-red-100">Despesas do Mês</span>
              <ArrowDownRight size={20} />
            </div>
            <div className="text-3xl font-bold">R$ {analytics.total_expense.toFixed(2)}</div>
          </div>

          <div className={`bg-gradient-to-br ${analytics.balance >= 0 ? 'from-blue-500 to-blue-600' : 'from-orange-500 to-orange-600'} rounded-lg p-6 text-white shadow-lg`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-blue-100">Saldo do Mês</span>
              <DollarSign size={20} />
            </div>
            <div className="text-3xl font-bold">R$ {analytics.balance.toFixed(2)}</div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-purple-100">Taxa de Economia</span>
              <TrendingUp size={20} />
            </div>
            <div className="text-3xl font-bold">{analytics.savings_rate}%</div>
          </div>
        </div>

        {/* Patrimônio e Dívidas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="text-green-600" size={20} />
              Patrimônio Líquido
            </h3>
            <div className="text-4xl font-bold text-gray-800 mb-4">
              R$ {analytics.net_worth.toFixed(2)}
            </div>
            <div className="space-y-2">
              {accounts.map(acc => (
                <div key={acc.id} className="flex justify-between text-sm">
                  <span className="text-gray-600">{acc.name}</span>
                  <span className={acc.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                    R$ {acc.balance.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertCircle className="text-red-600" size={20} />
              Resumo de Dívidas
            </h3>
            <div className="text-4xl font-bold text-red-600 mb-4">
              R$ {analytics.total_debt.toFixed(2)}
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Pagamento Mensal Total</span>
                <span className="text-orange-600 font-semibold">R$ {analytics.monthly_debt_payments.toFixed(2)}</span>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                {debts.length} dívida(s) ativa(s)
              </div>
            </div>
          </div>
        </div>

        {/* Despesas por Categoria */}
        {analytics.expenses_by_category && analytics.expenses_by_category.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <PieChart size={20} />
              Despesas por Categoria (Mês Atual)
            </h3>
            <div className="space-y-3">
              {analytics.expenses_by_category.map((cat, idx) => {
                const percentage = (cat.total / analytics.total_expense * 100).toFixed(1);
                return (
                  <div key={idx}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="flex items-center gap-2">
                        <span>{cat.icon}</span>
                        <span className="font-medium">{cat.name}</span>
                      </span>
                      <span className="text-sm">
                        R$ {cat.total.toFixed(2)} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all duration-300"
                        style={{ width: `${percentage}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Últimas transações */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calendar size={20} />
            Últimas Transações
          </h3>
          <div className="space-y-2">
            {transactions.slice(0, 5).map(t => (
              <div key={t.id} className="flex justify-between items-center py-2 border-b last:border-0">
                <div>
                  <div className="font-medium">{t.description}</div>
                  <div className="text-xs text-gray-500">{t.date}</div>
                </div>
                <div className={`font-semibold ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'} R$ {Math.abs(t.amount).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Transactions Render
  const renderTransactions = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Transações</h2>
        <button
          onClick={() => setShowTransactionForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <PlusCircle size={20} />
          Nova Transação
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descrição</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Categoria</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Valor</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {transactions.map(t => {
              const category = categories.find(c => c.id === t.category_id);
              return (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{t.date}</td>
                  <td className="px-6 py-4 text-sm">
                    <div>{t.description}</div>
                    {t.tags && (
                      <div className="text-xs text-gray-500 mt-1">{t.tags}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {category ? `${category.icon} ${category.name}` : '-'}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-semibold ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {t.type === 'income' ? '+' : '-'} R$ {Math.abs(t.amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button onClick={() => editTransaction(t)} className="text-blue-600 hover:text-blue-800 mr-3">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDeleteTransaction(t.id)} className="text-red-600 hover:text-red-800">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Categories Render
  const renderCategories = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Categorias</h2>
        <button
          onClick={() => setShowCategoryForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <PlusCircle size={20} />
          Nova Categoria
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map(cat => (
          <div key={cat.id} className="bg-white rounded-lg shadow p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-3xl">{cat.icon}</div>
              <div>
                <div className="font-semibold">{cat.name}</div>
                <div className="text-sm text-gray-500">
                  {cat.type === 'income' ? 'Receita' : 'Despesa'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full" style={{ backgroundColor: cat.color }} />
              <button onClick={() => editCategory(cat)} className="text-blue-600 hover:text-blue-800">
                <Edit2 size={16} />
              </button>
              <button onClick={() => handleDeleteCategory(cat.id)} className="text-red-600 hover:text-red-800">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Goals Render
  const renderGoals = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Metas Financeiras</h2>
        <button
          onClick={() => setShowGoalForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <PlusCircle size={20} />
          Nova Meta
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {goals.map(goal => {
          const progress = (goal.current / goal.target * 100).toFixed(1);
          const daysLeft = Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24));
          return (
            <div key={goal.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-semibold">{goal.name}</h3>
                  <p className="text-sm text-gray-500">
                    Prazo: {goal.deadline} ({daysLeft} dias restantes)
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs ${
                    goal.priority === 'high' ? 'bg-red-100 text-red-700' :
                    goal.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {goal.priority === 'high' ? 'Alta' : goal.priority === 'medium' ? 'Média' : 'Baixa'}
                  </span>
                  <button onClick={() => editGoal(goal)} className="text-blue-600 hover:text-blue-800">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDeleteGoal(goal.id)} className="text-red-600 hover:text-red-800">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="mb-2">
                <div className="flex justify-between text-sm mb-1">
                  <span>R$ {goal.current.toFixed(2)} de R$ {goal.target.toFixed(2)}</span>
                  <span className="font-semibold">{progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 text-sm text-gray-600">
                Faltam R$ {(goal.target - goal.current).toFixed(2)} •
                Recomendado poupar R$ {daysLeft > 0 ? ((goal.target - goal.current) / (daysLeft / 30)).toFixed(2) : '0.00'} por mês
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Debts Render
  const renderDebts = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gestão de Dívidas</h2>
        <button
          onClick={() => setShowDebtForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <PlusCircle size={20} />
          Nova Dívida
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {debts.map(debt => {
          const progress = (debt.paid / debt.total * 100).toFixed(1);
          const remaining = debt.total - debt.paid;
          const installmentsLeft = debt.installments - debt.current_installment;
          return (
            <div key={debt.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-semibold">{debt.name}</h3>
                  <p className="text-sm text-gray-500">
                    Parcela {debt.current_installment}/{debt.installments} • Término: {debt.end_date}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => editDebt(debt)} className="text-blue-600 hover:text-blue-800">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDeleteDebt(debt.id)} className="text-red-600 hover:text-red-800">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>R$ {debt.paid.toFixed(2)} de R$ {debt.total.toFixed(2)}</span>
                  <span className="font-semibold">{progress}% pago</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-orange-500 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Falta Pagar:</span>
                  <div className="text-lg font-semibold text-red-600">R$ {remaining.toFixed(2)}</div>
                </div>
                <div>
                  <span className="text-gray-600">Parcela Mensal:</span>
                  <div className="text-lg font-semibold">R$ {debt.monthly_payment.toFixed(2)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Accounts Render
  const renderAccounts = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Contas</h2>
        <button
          onClick={() => setShowAccountForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <PlusCircle size={20} />
          Nova Conta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {accounts.map(acc => (
          <div key={acc.id} className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold">{acc.name}</h3>
                <p className="text-sm text-gray-500 capitalize">{acc.type}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => editAccount(acc)} className="text-blue-600 hover:text-blue-800">
                  <Edit2 size={16} />
                </button>
                <button onClick={() => handleDeleteAccount(acc.id)} className="text-red-600 hover:text-red-800">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className={`text-3xl font-bold ${acc.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              R$ {acc.balance.toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 text-white p-2 rounded-lg">
                <DollarSign size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">FinanceControl Pro</h1>
                <p className="text-sm text-gray-500">Sua Central de Inteligência Financeira</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-500">Bem-vindo, {user?.name}</div>
                <div className="text-xs text-gray-400">{user?.email}</div>
              </div>
              <button
                onClick={logout}
                className="bg-red-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-red-600"
              >
                <LogOut size={18} />
                Sair
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'transactions', label: 'Transações', icon: Calendar },
              { id: 'categories', label: 'Categorias', icon: Tag },
              { id: 'goals', label: 'Metas', icon: Target },
              { id: 'debts', label: 'Dívidas', icon: AlertCircle },
              { id: 'accounts', label: 'Contas', icon: DollarSign },
              { id: 'advanced', label: 'Análises', icon: Activity },
              { id: 'projections', label: 'Projeções', icon: TrendingUp },
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600 font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'dashboard' && (
  <>
    {renderDashboard()}
    <div className="mt-6">
      <DataManagement onDataChanged={() => window.location.reload()} />
    </div>
  </>
)}  
        {activeTab === 'transactions' && renderTransactions()}
        {activeTab === 'categories' && renderCategories()}
        {activeTab === 'goals' && renderGoals()}
        {activeTab === 'debts' && renderDebts()}
        {activeTab === 'accounts' && renderAccounts()}
        {activeTab === 'advanced' && <AdvancedAnalytics />}
        {activeTab === 'projections' && <ProjectionsScore />}
        
      </main>

      {/* Transaction Modal */}
      <Modal show={showTransactionForm} onClose={closeTransactionForm} title={editingItem ? 'Editar Transação' : 'Nova Transação'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Data</label>
            <input
              type="date"
              value={transactionForm.date}
              onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tipo</label>
            <select
              value={transactionForm.type}
              onChange={(e) => setTransactionForm({ ...transactionForm, type: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Descrição</label>
            <input
              type="text"
              value={transactionForm.description}
              onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
              placeholder="Ex: Compra no supermercado"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              value={transactionForm.amount}
              onChange={(e) => setTransactionForm({ ...transactionForm, amount: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Categoria</label>
            <select
              value={transactionForm.category_id}
              onChange={(e) => setTransactionForm({ ...transactionForm, category_id: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Selecione...</option>
              {categories.filter(c => c.type === transactionForm.type).map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Conta</label>
            <select
              value={transactionForm.account_id}
              onChange={(e) => setTransactionForm({ ...transactionForm, account_id: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Selecione...</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>{acc.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tags (separadas por vírgula)</label>
            <input
              type="text"
              value={transactionForm.tags}
              onChange={(e) => setTransactionForm({ ...transactionForm, tags: e.target.value })}
              placeholder="Ex: recorrente, fixo"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <button
            onClick={handleSaveTransaction}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {editingItem ? 'Atualizar' : 'Salvar'} Transação
          </button>
        </div>
      </Modal>

      {/* Category Modal */}
      <Modal show={showCategoryForm} onClose={closeCategoryForm} title={editingItem ? 'Editar Categoria' : 'Nova Categoria'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome</label>
            <input
              type="text"
              value={categoryForm.name}
              onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
              placeholder="Ex: Educação"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tipo</label>
            <select
              value={categoryForm.type}
              onChange={(e) => setCategoryForm({ ...categoryForm, type: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Ícone (emoji)</label>
            <input
              type="text"
              value={categoryForm.icon}
              onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
              placeholder="📚"
              className="w-full border rounded-lg px-3 py-2 text-2xl"
              maxLength={2}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Cor</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={categoryForm.color}
                onChange={(e) => setCategoryForm({ ...categoryForm, color: e.target.value })}
                className="w-16 h-10 border rounded-lg cursor-pointer"
              />
              <input
                type="text"
                value={categoryForm.color}
                onChange={(e) => setCategoryForm({ ...categoryForm, color: e.target.value })}
                className="flex-1 border rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <button
            onClick={handleSaveCategory}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {editingItem ? 'Atualizar' : 'Salvar'} Categoria
          </button>
        </div>
      </Modal>

      {/* Goal Modal */}
      <Modal show={showGoalForm} onClose={closeGoalForm} title={editingItem ? 'Editar Meta' : 'Nova Meta'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome da Meta</label>
            <input
              type="text"
              value={goalForm.name}
              onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
              placeholder="Ex: Comprar Moto"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Valor Alvo (R$)</label>
            <input
              type="number"
              step="0.01"
              value={goalForm.target}
              onChange={(e) => setGoalForm({ ...goalForm, target: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Valor Atual (R$)</label>
            <input
              type="number"
              step="0.01"
              value={goalForm.current}
              onChange={(e) => setGoalForm({ ...goalForm, current: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Data Limite</label>
            <input
              type="date"
              value={goalForm.deadline}
              onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Prioridade</label>
            <select
              value={goalForm.priority}
              onChange={(e) => setGoalForm({ ...goalForm, priority: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
            </select>
          </div>

          <button
            onClick={handleSaveGoal}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {editingItem ? 'Atualizar' : 'Salvar'} Meta
          </button>
        </div>
      </Modal>

      {/* Debt Modal */}
      <Modal show={showDebtForm} onClose={closeDebtForm} title={editingItem ? 'Editar Dívida' : 'Nova Dívida'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome da Dívida</label>
            <input
              type="text"
              value={debtForm.name}
              onChange={(e) => setDebtForm({ ...debtForm, name: e.target.value })}
              placeholder="Ex: Notebook - Parcelamento"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Valor Total (R$)</label>
            <input
              type="number"
              step="0.01"
              value={debtForm.total}
              onChange={(e) => setDebtForm({ ...debtForm, total: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Já Pago (R$)</label>
            <input
              type="number"
              step="0.01"
              value={debtForm.paid}
              onChange={(e) => setDebtForm({ ...debtForm, paid: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Número de Parcelas</label>
            <input
              type="number"
              value={debtForm.installments}
              onChange={(e) => setDebtForm({ ...debtForm, installments: e.target.value })}
              placeholder="60"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Parcela Atual</label>
            <input
              type="number"
              value={debtForm.current_installment}
              onChange={(e) => setDebtForm({ ...debtForm, current_installment: e.target.value })}
              placeholder="0"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Valor da Parcela (R$)</label>
            <input
              type="number"
              step="0.01"
              value={debtForm.monthly_payment}
              onChange={(e) => setDebtForm({ ...debtForm, monthly_payment: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Data de Término</label>
            <input
              type="date"
              value={debtForm.end_date}
              onChange={(e) => setDebtForm({ ...debtForm, end_date: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <button
            onClick={handleSaveDebt}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {editingItem ? 'Atualizar' : 'Salvar'} Dívida
          </button>
        </div>
      </Modal>

      {/* Account Modal */}
      <Modal show={showAccountForm} onClose={closeAccountForm} title={editingItem ? 'Editar Conta' : 'Nova Conta'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome da Conta</label>
            <input
              type="text"
              value={accountForm.name}
              onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
              placeholder="Ex: Conta Corrente"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tipo</label>
            <select
              value={accountForm.type}
              onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="checking">Conta Corrente</option>
              <option value="savings">Poupança</option>
              <option value="credit">Cartão de Crédito</option>
              <option value="investment">Investimento</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Saldo Inicial (R$)</label>
            <input
              type="number"
              step="0.01"
              value={accountForm.balance}
              onChange={(e) => setAccountForm({ ...accountForm, balance: e.target.value })}
              placeholder="0.00"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <button
            onClick={handleSaveAccount}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {editingItem ? 'Atualizar' : 'Salvar'} Conta
          </button>
        </div>
      </Modal>
    </div>
  );
};

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600">Carregando...</div>
        </div>
      </div>
    );
  }

  return user ? <FinanceApp /> : <AuthScreen />;
}

function AppWrapper() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}

export default AppWrapper;