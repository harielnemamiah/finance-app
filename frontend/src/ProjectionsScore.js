import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, DollarSign, Target, AlertTriangle, CheckCircle, Activity, BarChart3, RefreshCw, Settings } from 'lucide-react';
import Plot from 'react-plotly.js';

const api = axios.create({
  baseURL: 'http://localhost:8000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const ProjectionsScore = () => {
  const [activeTab, setActiveTab] = useState('cashflow');
  const [loading, setLoading] = useState(false);
  
  // Configurações editáveis
  const [config, setConfig] = useState({
    monthly_income: 3800,
    fixed_expenses: [
      { name: 'Contribuição Casa', amount: 400 },
      { name: 'Academia', amount: 98 },
      { name: 'Ouvido', amount: 98 },
      { name: 'Terreno', amount: 260 },
      { name: 'Título Cap', amount: 40 },
      { name: 'Mandarim', amount: 90 },
      { name: 'Celular', amount: 155 },
      { name: 'Transporte', amount: 35 }
    ],
    months: 12,
    initial_balance: 0
  });

  const [projection, setProjection] = useState(null);
  const [healthScore, setHealthScore] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [showConfig, setShowConfig] = useState(false);

  // Simulador
  const [simConfig, setSimConfig] = useState({
    new_expense_name: '',
    new_expense_amount: '',
    remove_expense: '',
    income_change: ''
  });

  useEffect(() => {
    loadProjection();
    loadHealthScore();
  }, []);

  const loadProjection = async () => {
    setLoading(true);
    try {
      const response = await api.post('/projections/cashflow', config);
      setProjection(response.data);
    } catch (error) {
      console.error('Erro ao carregar projeção:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadHealthScore = async () => {
    try {
      const total_fixed = config.fixed_expenses.reduce((sum, exp) => sum + exp.amount, 0);
      const scoreConfig = {
        monthly_income: config.monthly_income,
        monthly_expenses: total_fixed + 500, // Estimativa de variáveis
        total_debt: 5000, // Placeholder - pode ser editado
        monthly_debt_payments: total_fixed,
        emergency_fund: 280, // Valor mencionado
        investments: 40 // Título cap
      };

      const response = await api.post('/projections/health-score', scoreConfig);
      setHealthScore(response.data);
    } catch (error) {
      console.error('Erro ao calcular score:', error);
    }
  };

  const runSimulation = async () => {
    try {
      const changes = {};
      
      if (simConfig.new_expense_name && simConfig.new_expense_amount) {
        changes.new_expense = {
          name: simConfig.new_expense_name,
          amount: parseFloat(simConfig.new_expense_amount)
        };
      }
      
      if (simConfig.remove_expense) {
        changes.remove_expense = simConfig.remove_expense;
      }
      
      if (simConfig.income_change) {
        changes.income_change = parseFloat(simConfig.income_change);
      }

      const response = await api.post('/projections/simulate', {
        base_config: config,
        changes
      });

      setSimulation(response.data);
    } catch (error) {
      console.error('Erro ao simular:', error);
    }
  };

  const renderCashflowChart = () => {
    if (!projection) return null;

    const data = projection.projections;

    return (
      <Plot
        data={[
          {
            x: data.map(p => p.month),
            y: data.map(p => p.income),
            type: 'bar',
            name: 'Receitas',
            marker: { color: '#22c55e' }
          },
          {
            x: data.map(p => p.month),
            y: data.map(p => p.total_expenses),
            type: 'bar',
            name: 'Despesas',
            marker: { color: '#ef4444' }
          },
          {
            x: data.map(p => p.month),
            y: data.map(p => p.cumulative_balance),
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Saldo Acumulado',
            line: { color: '#3b82f6', width: 3 },
            marker: { size: 8 },
            yaxis: 'y2'
          }
        ]}
        layout={{
          title: 'Projeção de Fluxo de Caixa - 12 Meses',
          xaxis: { title: 'Mês' },
          yaxis: { title: 'Receitas/Despesas (R$)' },
          yaxis2: {
            title: 'Saldo Acumulado (R$)',
            overlaying: 'y',
            side: 'right'
          },
          legend: { orientation: 'h', y: -0.2 },
          height: 500,
          hovermode: 'x unified'
        }}
        config={{ displayModeBar: false }}
        style={{ width: '100%' }}
      />
    );
  };

  const renderHealthScoreRadar = () => {
    if (!healthScore) return null;

    const scores = healthScore.scores;

    return (
      <Plot
        data={[{
          type: 'scatterpolar',
          r: [
            scores.savings.score,
            scores.debt.score,
            scores.emergency.score,
            scores.investments.score
          ],
          theta: [
            'Taxa de Poupança',
            'Controle de Dívidas',
            'Reserva Emergência',
            'Investimentos'
          ],
          fill: 'toself',
          name: 'Sua Pontuação',
          marker: { color: '#3b82f6' },
          line: { color: '#3b82f6', width: 2 }
        },
        {
          type: 'scatterpolar',
          r: [25, 25, 25, 25],
          theta: [
            'Taxa de Poupança',
            'Controle de Dívidas',
            'Reserva Emergência',
            'Investimentos'
          ],
          fill: 'toself',
          name: 'Pontuação Máxima',
          marker: { color: '#22c55e' },
          line: { color: '#22c55e', width: 1, dash: 'dash' },
          opacity: 0.3
        }]}
        layout={{
          polar: {
            radialaxis: {
              visible: true,
              range: [0, 25]
            }
          },
          showlegend: true,
          height: 400
        }}
        config={{ displayModeBar: false }}
        style={{ width: '100%' }}
      />
    );
  };

  const renderCashflowTab = () => (
    <div className="space-y-6">
      {/* Controles */}
      <div className="bg-white rounded-lg shadow p-4 flex justify-between items-center">
        <div className="flex gap-4">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
          >
            <Settings size={18} />
            Configurar
          </button>
          <button
            onClick={loadProjection}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            disabled={loading}
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Config Panel */}
      {showConfig && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Configuração</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Renda Mensal (R$)</label>
              <input
                type="number"
                value={config.monthly_income}
                onChange={(e) => setConfig({...config, monthly_income: parseFloat(e.target.value)})}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Meses a Projetar</label>
              <input
                type="number"
                value={config.months}
                onChange={(e) => setConfig({...config, months: parseInt(e.target.value)})}
                className="w-full border rounded px-3 py-2"
                min="1"
                max="24"
              />
            </div>
          </div>
          
          <div className="mt-4">
            <label className="block text-sm font-medium mb-2">Despesas Fixas</label>
            {config.fixed_expenses.map((exp, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={exp.name}
                  onChange={(e) => {
                    const newExp = [...config.fixed_expenses];
                    newExp[idx].name = e.target.value;
                    setConfig({...config, fixed_expenses: newExp});
                  }}
                  className="flex-1 border rounded px-3 py-1"
                />
                <input
                  type="number"
                  value={exp.amount}
                  onChange={(e) => {
                    const newExp = [...config.fixed_expenses];
                    newExp[idx].amount = parseFloat(e.target.value);
                    setConfig({...config, fixed_expenses: newExp});
                  }}
                  className="w-32 border rounded px-3 py-1"
                />
                <button
                  onClick={() => {
                    const newExp = config.fixed_expenses.filter((_, i) => i !== idx);
                    setConfig({...config, fixed_expenses: newExp});
                  }}
                  className="px-3 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              onClick={() => {
                setConfig({
                  ...config,
                  fixed_expenses: [...config.fixed_expenses, { name: 'Nova', amount: 0 }]
                });
              }}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              + Adicionar Despesa
            </button>
          </div>
        </div>
      )}

      {/* Gráfico */}
      {projection && (
        <div className="bg-white rounded-lg shadow p-6">
          {renderCashflowChart()}
        </div>
      )}

      {/* Resumo */}
      {projection && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Saldo Final</div>
            <div className={`text-2xl font-bold ${
              projection.summary.final_balance >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              R$ {projection.summary.final_balance.toFixed(2)}
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Saldo Médio</div>
            <div className="text-2xl font-bold text-blue-600">
              R$ {projection.summary.avg_monthly_balance.toFixed(2)}
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Meses no Vermelho</div>
            <div className={`text-2xl font-bold ${
              projection.summary.months_in_deficit === 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {projection.summary.months_in_deficit}
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600 mb-1">Menor Saldo</div>
            <div className={`text-2xl font-bold ${
              projection.summary.lowest_balance >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              R$ {projection.summary.lowest_balance.toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Alertas */}
      {projection && projection.critical_months.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-red-600 flex-shrink-0" size={24} />
            <div>
              <div className="font-semibold text-red-900 mb-2">
                Meses Críticos Detectados
              </div>
              <div className="text-sm text-red-800">
                {projection.critical_months.map((m, idx) => (
                  <div key={idx}>
                    • {m.month}: Saldo {m.cumulative_balance >= 0 ? 'baixo' : 'negativo'} 
                    (R$ {m.cumulative_balance.toFixed(2)})
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderSimulatorTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Simular Cenário "E Se"</h3>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nova Despesa (Nome)</label>
              <input
                type="text"
                value={simConfig.new_expense_name}
                onChange={(e) => setSimConfig({...simConfig, new_expense_name: e.target.value})}
                placeholder="Ex: Moto"
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Valor Mensal (R$)</label>
              <input
                type="number"
                value={simConfig.new_expense_amount}
                onChange={(e) => setSimConfig({...simConfig, new_expense_amount: e.target.value})}
                placeholder="400"
                className="w-full border rounded px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Remover Despesa</label>
            <select
              value={simConfig.remove_expense}
              onChange={(e) => setSimConfig({...simConfig, remove_expense: e.target.value})}
              className="w-full border rounded px-3 py-2"
            >
              <option value="">Nenhuma</option>
              {config.fixed_expenses.map((exp, idx) => (
                <option key={idx} value={exp.name}>{exp.name} (R$ {exp.amount})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Mudança na Renda (R$)</label>
            <input
              type="number"
              value={simConfig.income_change}
              onChange={(e) => setSimConfig({...simConfig, income_change: e.target.value})}
              placeholder="+500 ou -200"
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <button
            onClick={runSimulation}
            className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Activity size={20} />
            Simular Cenário
          </button>
        </div>
      </div>

      {/* Resultado da Simulação */}
      {simulation && (
        <div className={`border-2 rounded-lg p-6 ${
          simulation.impact.risk_level === 'low' ? 'border-green-500 bg-green-50' :
          simulation.impact.risk_level === 'medium' ? 'border-yellow-500 bg-yellow-50' :
          'border-red-500 bg-red-50'
        }`}>
          <div className="flex items-start gap-4 mb-4">
            {simulation.impact.viable ? (
              <CheckCircle className="text-green-600 flex-shrink-0" size={32} />
            ) : (
              <AlertTriangle className="text-red-600 flex-shrink-0" size={32} />
            )}
            <div>
              <h4 className="text-xl font-bold mb-2">
                Resultado: {simulation.impact.viable ? 'Viável' : 'Atenção'}
              </h4>
              <p className="text-sm mb-4">{simulation.impact.recommendation}</p>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-gray-600">Saldo Final</div>
                  <div className={`text-lg font-bold ${
                    simulation.result.summary.final_balance >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    R$ {simulation.result.summary.final_balance.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600">Meses no Déficit</div>
                  <div className={`text-lg font-bold ${
                    simulation.result.summary.months_in_deficit === 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {simulation.result.summary.months_in_deficit}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600">Nível de Risco</div>
                  <div className={`text-lg font-bold ${
                    simulation.impact.risk_level === 'low' ? 'text-green-600' :
                    simulation.impact.risk_level === 'medium' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {simulation.impact.risk_level === 'low' ? 'Baixo' :
                     simulation.impact.risk_level === 'medium' ? 'Médio' : 'Alto'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderScoreTab = () => (
    <div className="space-y-6">
      {healthScore && (
        <>
          {/* Score Principal */}
          <div className={`bg-gradient-to-br rounded-lg p-8 text-white shadow-lg ${
            healthScore.color === 'green' ? 'from-green-500 to-green-600' :
            healthScore.color === 'blue' ? 'from-blue-500 to-blue-600' :
            healthScore.color === 'yellow' ? 'from-yellow-500 to-yellow-600' :
            'from-red-500 to-red-600'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm opacity-90 mb-1">Score de Saúde Financeira</div>
                <div className="text-6xl font-bold">{healthScore.total_score}</div>
                <div className="text-xl mt-2">{healthScore.classification}</div>
              </div>
              <Target size={80} className="opacity-30" />
            </div>
            <div className="w-full bg-white bg-opacity-30 rounded-full h-3 mt-4">
              <div 
                className="bg-white h-3 rounded-full transition-all duration-500"
                style={{ width: `${healthScore.total_score}%` }}
              />
            </div>
          </div>

          {/* Gráfico Radar */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Radar de Saúde Financeira</h3>
            {renderHealthScoreRadar()}
          </div>

          {/* Detalhamento */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(healthScore.scores).map(([key, data]) => (
              <div key={key} className="bg-white rounded-lg shadow p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-sm font-medium text-gray-700">{data.description}</div>
                  <div className="text-lg font-bold text-blue-600">
                    {data.score.toFixed(0)}/{data.max}
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(data.score / data.max) * 100}%` }}
                  />
                </div>
                <div className="text-xs text-gray-500">Meta: {data.target}</div>
              </div>
            ))}
          </div>

          {/* Recomendações */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Recomendações Personalizadas</h3>
            <div className="space-y-3">
              {healthScore.recommendations.map((rec, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                    {idx + 1}
                  </div>
                  <div className="text-gray-700">{rec}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Projeções e Score</h2>
          <p className="text-gray-600">Planeje seu futuro financeiro</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          {[
            { id: 'cashflow', label: 'Fluxo de Caixa', icon: TrendingUp },
            { id: 'simulator', label: 'Simulador', icon: Activity },
            { id: 'score', label: 'Score', icon: Target }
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
        </nav>
      </div>

      {/* Content */}
      <div>
        {activeTab === 'cashflow' && renderCashflowTab()}
        {activeTab === 'simulator' && renderSimulatorTab()}
        {activeTab === 'score' && renderScoreTab()}
      </div>
    </div>
  );
};

export default ProjectionsScore;