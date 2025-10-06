import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, TrendingDown, AlertTriangle, Calendar, DollarSign, Target, Activity, BarChart3, Zap } from 'lucide-react';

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

const AdvancedAnalytics = () => {
  const [patterns, setPatterns] = useState(null);
  const [leaks, setLeaks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const [patternsRes, leaksRes] = await Promise.all([
        api.get('/analytics/advanced/patterns?months=6'),
        api.get('/analytics/advanced/leaks?months=3')
      ]);
      
      setPatterns(patternsRes.data);
      setLeaks(leaksRes.data);
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600">Analisando seus dados...</div>
        </div>
      </div>
    );
  }

  const renderOverview = () => {
    if (!patterns?.has_data && !leaks?.has_data) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <AlertTriangle className="mx-auto mb-4 text-yellow-600" size={48} />
          <h3 className="text-xl font-semibold text-yellow-900 mb-2">Dados Insuficientes</h3>
          <p className="text-yellow-800">Adicione mais transações para gerar análises detalhadas.</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Cards de Insights Principais */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Vazamento de Caixa */}
          {leaks?.has_data && (
            <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-red-100">Vazamento Detectado</span>
                <Zap size={24} />
              </div>
              <div className="text-3xl font-bold mb-2">
                R$ {leaks.leaks.unmapped_total.toFixed(2)}
              </div>
              <div className="text-sm text-red-100">
                {leaks.leaks.unmapped_count} transações não categorizadas
              </div>
              <div className="mt-4 bg-red-400 bg-opacity-30 rounded p-2 text-sm">
                {leaks.leak_percentage.toFixed(1)}% do total de gastos
              </div>
            </div>
          )}

          {/* Micro-gastos */}
          {leaks?.has_data && (
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-orange-100">Gastos Pequenos</span>
                <Activity size={24} />
              </div>
              <div className="text-3xl font-bold mb-2">
                R$ {leaks.leaks.micro_expenses.total.toFixed(2)}
              </div>
              <div className="text-sm text-orange-100">
                {leaks.leaks.micro_expenses.count} transações &lt; R$ 20
              </div>
              <div className="mt-4 bg-orange-400 bg-opacity-30 rounded p-2 text-sm">
                Acumulam sem você perceber
              </div>
            </div>
          )}

          {/* Padrão de Fim de Semana */}
          {patterns?.has_data && patterns.temporal_patterns?.weekend_effect && (
            <div className={`bg-gradient-to-br ${
              patterns.temporal_patterns.weekend_effect.difference_pct > 0 
                ? 'from-purple-500 to-purple-600' 
                : 'from-green-500 to-green-600'
            } rounded-lg p-6 text-white shadow-lg`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-purple-100">Fim de Semana</span>
                <Calendar size={24} />
              </div>
              <div className="text-3xl font-bold mb-2">
                {patterns.temporal_patterns.weekend_effect.difference_pct > 0 ? '+' : ''}
                {patterns.temporal_patterns.weekend_effect.difference_pct.toFixed(1)}%
              </div>
              <div className="text-sm text-purple-100">
                vs dias de semana
              </div>
              <div className="mt-4 bg-purple-400 bg-opacity-30 rounded p-2 text-sm">
                Média FDS: R$ {patterns.temporal_patterns.weekend_effect.weekend_avg.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        {/* Alertas de Anomalias */}
        {leaks?.has_data && leaks.leaks.anomalies.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="text-red-600" size={20} />
              Gastos Anormais Detectados
            </h3>
            <div className="space-y-3">
              {leaks.leaks.anomalies.slice(0, 5).map((anomaly, idx) => (
                <div key={idx} className="border-l-4 border-red-500 pl-4 py-2 bg-red-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-gray-900">{anomaly.description}</div>
                      <div className="text-sm text-gray-600">
                        {anomaly.category} • {anomaly.date}
                      </div>
                      <div className="text-xs text-red-600 mt-1">
                        {anomaly.deviation_pct.toFixed(0)}% acima do esperado ({anomaly.expected_range})
                      </div>
                    </div>
                    <div className="text-lg font-bold text-red-600">
                      R$ {anomaly.amount.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {leaks.leaks.anomalies.length > 5 && (
              <div className="mt-4 text-center text-sm text-gray-500">
                + {leaks.leaks.anomalies.length - 5} anomalias adicionais
              </div>
            )}
          </div>
        )}

        {/* Padrão Pós-Salário */}
        {patterns?.has_data && patterns.temporal_patterns?.payday_effect && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <DollarSign className="text-blue-600" size={20} />
              Comportamento Pós-Salário
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-600 mb-1">Primeiros 5 dias do mês</div>
                <div className="text-2xl font-bold text-blue-600">
                  R$ {patterns.temporal_patterns.payday_effect.payday_total.toFixed(2)}
                </div>
                <div className="text-sm text-gray-500">
                  {patterns.temporal_patterns.payday_effect.payday_pct.toFixed(1)}% do total mensal
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Resto do mês</div>
                <div className="text-2xl font-bold text-gray-700">
                  R$ {patterns.temporal_patterns.payday_effect.other_total.toFixed(2)}
                </div>
                <div className="text-sm text-gray-500">
                  {patterns.temporal_patterns.payday_effect.other_pct.toFixed(1)}% do total mensal
                </div>
              </div>
            </div>
            {patterns.temporal_patterns.payday_effect.payday_pct > 40 && (
              <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded p-3 text-sm text-yellow-800">
                <AlertTriangle size={16} className="inline mr-2" />
                Você gasta muito logo após receber. Considere distribuir melhor ao longo do mês.
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPatterns = () => {
    if (!patterns?.has_data) {
      return <div className="text-center text-gray-500">Dados insuficientes para análise de padrões</div>;
    }

    const weekly = patterns.temporal_patterns?.weekly;
    const trends = patterns.category_trends;

    return (
      <div className="space-y-6">
        {/* Padrão Semanal */}
        {weekly && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Gastos por Dia da Semana</h3>
            <div className="space-y-2">
              {Object.entries(weekly.data).map(([day, stats]) => {
                const dayTranslation = {
                  'Monday': 'Segunda',
                  'Tuesday': 'Terça',
                  'Wednesday': 'Quarta',
                  'Thursday': 'Quinta',
                  'Friday': 'Sexta',
                  'Saturday': 'Sábado',
                  'Sunday': 'Domingo'
                };
                
                const maxAmount = Math.max(...Object.values(weekly.data).map(s => s.sum));
                const percentage = (stats.sum / maxAmount * 100);
                
                return (
                  <div key={day}>
                    <div className="flex justify-between mb-1">
                      <span className="font-medium">{dayTranslation[day]}</span>
                      <span className="text-sm">
                        R$ {stats.sum.toFixed(2)} ({stats.count} transações)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 bg-blue-50 p-4 rounded">
              <div>
                <div className="text-sm text-gray-600">Dia de maior gasto</div>
                <div className="text-lg font-bold text-blue-600">{weekly.highest_day}</div>
                <div className="text-sm">R$ {weekly.highest_amount.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Dia de menor gasto</div>
                <div className="text-lg font-bold text-green-600">{weekly.lowest_day}</div>
                <div className="text-sm">R$ {weekly.lowest_amount.toFixed(2)}</div>
              </div>
            </div>
          </div>
        )}

        {/* Tendências por Categoria */}
        {trends && Object.keys(trends).length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Tendências por Categoria</h3>
            <div className="space-y-4">
              {Object.entries(trends).map(([category, data]) => (
                <div key={category} className="border-b pb-4 last:border-0">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-medium text-gray-900">{category}</div>
                      <div className="text-sm text-gray-600">
                        Média: R$ {data.average.toFixed(2)} • Último mês: R$ {data.last_month.toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {data.trend === 'crescente' && (
                        <span className="flex items-center text-red-600">
                          <TrendingUp size={16} className="mr-1" />
                          {data.trend_pct.toFixed(1)}%
                        </span>
                      )}
                      {data.trend === 'decrescente' && (
                        <span className="flex items-center text-green-600">
                          <TrendingDown size={16} className="mr-1" />
                          {Math.abs(data.trend_pct).toFixed(1)}%
                        </span>
                      )}
                      {data.trend === 'estável' && (
                        <span className="text-gray-500 text-sm">Estável</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span>Volatilidade: {data.volatility.toFixed(1)}%</span>
                    <span className={`px-2 py-1 rounded ${
                      data.volatility < 20 ? 'bg-green-100 text-green-700' :
                      data.volatility < 50 ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {data.volatility < 20 ? 'Estável' : data.volatility < 50 ? 'Moderada' : 'Alta'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderInsights = () => {
    const insights = [];

    // Gerar insights baseados nos dados
    if (leaks?.has_data) {
      if (leaks.leak_percentage > 20) {
        insights.push({
          type: 'warning',
          title: 'Alto Vazamento de Caixa',
          description: `${leaks.leak_percentage.toFixed(1)}% dos seus gastos não estão categorizados. Isso representa R$ ${leaks.leaks.unmapped_total.toFixed(2)} que você não sabe exatamente onde gastou.`,
          action: 'Categorize suas transações para ter visibilidade total.'
        });
      }

      if (leaks.leaks.micro_expenses.total > 300) {
        insights.push({
          type: 'info',
          title: 'Micro-gastos Acumulando',
          description: `Pequenos gastos (< R$ 20) somam R$ ${leaks.leaks.micro_expenses.total.toFixed(2)} no período. São ${leaks.leaks.micro_expenses.count} transações que passam despercebidas.`,
          action: 'Considere definir um limite diário para gastos pequenos.'
        });
      }

      if (leaks.leaks.anomalies.length > 0) {
        insights.push({
          type: 'alert',
          title: 'Gastos Fora do Padrão',
          description: `Detectamos ${leaks.leaks.anomalies.length} transações significativamente acima do seu padrão normal de gastos.`,
          action: 'Revise se esses gastos eram necessários e planejados.'
        });
      }
    }

    if (patterns?.has_data && patterns.temporal_patterns?.weekend_effect) {
      const weekendDiff = patterns.temporal_patterns.weekend_effect.difference_pct;
      if (weekendDiff > 30) {
        insights.push({
          type: 'warning',
          title: 'Fim de Semana Caro',
          description: `Você gasta ${weekendDiff.toFixed(1)}% a mais nos finais de semana comparado aos dias de semana.`,
          action: 'Planeje atividades de lazer mais econômicas para equilibrar.'
        });
      }
    }

    if (patterns?.has_data && patterns.temporal_patterns?.payday_effect) {
      const paydayPct = patterns.temporal_patterns.payday_effect.payday_pct;
      if (paydayPct > 40) {
        insights.push({
          type: 'warning',
          title: 'Efeito Pós-Salário Forte',
          description: `${paydayPct.toFixed(1)}% dos seus gastos mensais acontecem nos primeiros 5 dias após receber o salário.`,
          action: 'Distribua melhor seus gastos ao longo do mês para evitar apertos no final.'
        });
      }
    }

    if (insights.length === 0) {
      insights.push({
        type: 'success',
        title: 'Comportamento Saudável',
        description: 'Seus padrões de gastos estão equilibrados. Continue monitorando para manter o controle.',
        action: null
      });
    }

    const typeColors = {
      warning: 'border-yellow-500 bg-yellow-50',
      alert: 'border-red-500 bg-red-50',
      info: 'border-blue-500 bg-blue-50',
      success: 'border-green-500 bg-green-50'
    };

    const typeIcons = {
      warning: <AlertTriangle className="text-yellow-600" size={24} />,
      alert: <AlertTriangle className="text-red-600" size={24} />,
      info: <Activity className="text-blue-600" size={24} />,
      success: <Target className="text-green-600" size={24} />
    };

    return (
      <div className="space-y-4">
        {insights.map((insight, idx) => (
          <div key={idx} className={`border-l-4 ${typeColors[insight.type]} rounded-r-lg p-4`}>
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                {typeIcons[insight.type]}
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900 mb-1">{insight.title}</h4>
                <p className="text-gray-700 text-sm mb-2">{insight.description}</p>
                {insight.action && (
                  <div className="text-xs text-gray-600 bg-white bg-opacity-60 rounded p-2">
                    <strong>Ação recomendada:</strong> {insight.action}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Análises Avançadas</h2>
          <p className="text-gray-600">Descubra padrões e otimize seus gastos</p>
        </div>
        <button
          onClick={loadAnalytics}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <BarChart3 size={20} />
          Atualizar Análises
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          {[
            { id: 'overview', label: 'Visão Geral', icon: Activity },
            { id: 'patterns', label: 'Padrões', icon: Calendar },
            { id: 'insights', label: 'Insights', icon: Zap }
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
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'patterns' && renderPatterns()}
        {activeTab === 'insights' && renderInsights()}
      </div>
    </div>
  );
};

export default AdvancedAnalytics;