"""
Sistema de Análises Avançadas
Análise de padrões, vazamentos e comportamento financeiro
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timedelta, date
from typing import Dict, List, Optional
import pandas as pd
import numpy as np
from collections import defaultdict
import calendar

from database import SessionLocal
from models import User, Transaction
import crud

router = APIRouter(prefix="/analytics/advanced", tags=["Advanced Analytics"])

# Importar do main.py
from main import get_current_user

class PatternAnalyzer:
    """Analisador de padrões comportamentais"""
    
    def __init__(self, transactions: List[Transaction]):
        self.transactions = transactions
        self.df = self._to_dataframe()
    
    def _to_dataframe(self) -> pd.DataFrame:
        """Converte transações para DataFrame"""
        if not self.transactions:
            return pd.DataFrame()
        
        data = []
        for t in self.transactions:
            data.append({
                'id': t.id,
                'date': t.date,
                'description': t.description,
                'amount': abs(t.amount),
                'type': t.type,
                'category_id': t.category_id,
                'account_id': t.account_id,
                'tags': t.tags or ''
            })
        
        df = pd.DataFrame(data)
        df['date'] = pd.to_datetime(df['date'])
        df['day_of_week'] = df['date'].dt.dayofweek  # 0=Monday
        df['day_name'] = df['date'].dt.day_name()
        df['week_of_month'] = df['date'].dt.day.apply(lambda x: (x-1)//7 + 1)
        df['is_weekend'] = df['day_of_week'].isin([5, 6])
        df['is_payday'] = df['date'].dt.day.isin([1, 2, 3, 4, 5])  # Primeiros 5 dias
        df['month'] = df['date'].dt.month
        df['year'] = df['date'].dt.year
        
        return df
    
    def analyze_temporal_patterns(self) -> Dict:
        """Analisa padrões temporais de gastos"""
        if self.df.empty:
            return {}
        
        expenses = self.df[self.df['type'] == 'expense'].copy()
        
        if expenses.empty:
            return {}
        
        patterns = {}
        
        # Análise por dia da semana
        weekly_pattern = expenses.groupby('day_name')['amount'].agg(['sum', 'mean', 'count'])
        weekly_pattern = weekly_pattern.reindex([
            'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
        ])
        
        patterns['weekly'] = {
            'data': weekly_pattern.to_dict('index'),
            'highest_day': weekly_pattern['sum'].idxmax(),
            'highest_amount': float(weekly_pattern['sum'].max()),
            'lowest_day': weekly_pattern['sum'].idxmin(),
            'lowest_amount': float(weekly_pattern['sum'].min())
        }
        
        # Análise fim de semana vs semana
        weekend_avg = expenses[expenses['is_weekend']]['amount'].mean()
        weekday_avg = expenses[~expenses['is_weekend']]['amount'].mean()
        
        patterns['weekend_effect'] = {
            'weekend_avg': float(weekend_avg) if not pd.isna(weekend_avg) else 0,
            'weekday_avg': float(weekday_avg) if not pd.isna(weekday_avg) else 0,
            'difference_pct': float(((weekend_avg - weekday_avg) / weekday_avg * 100)) if weekday_avg > 0 else 0
        }
        
        # Análise pós-salário (primeiros 5 dias do mês)
        payday_expenses = expenses[expenses['is_payday']]['amount'].sum()
        other_expenses = expenses[~expenses['is_payday']]['amount'].sum()
        total_expenses = payday_expenses + other_expenses
        
        patterns['payday_effect'] = {
            'payday_total': float(payday_expenses),
            'payday_pct': float((payday_expenses / total_expenses * 100)) if total_expenses > 0 else 0,
            'other_total': float(other_expenses),
            'other_pct': float((other_expenses / total_expenses * 100)) if total_expenses > 0 else 0
        }
        
        # Análise por semana do mês
        weekly_in_month = expenses.groupby('week_of_month')['amount'].sum()
        
        patterns['monthly_distribution'] = {
            'by_week': weekly_in_month.to_dict(),
            'most_expensive_week': int(weekly_in_month.idxmax()) if not weekly_in_month.empty else 0,
            'most_expensive_amount': float(weekly_in_month.max()) if not weekly_in_month.empty else 0
        }
        
        return patterns
    
    def detect_leaks(self, category_mapping: Dict[int, str]) -> Dict:
        """Detecta vazamentos - gastos não mapeados ou anormais"""
        if self.df.empty:
            return {}
        
        expenses = self.df[self.df['type'] == 'expense'].copy()
        
        if expenses.empty:
            return {}
        
        leaks = {
            'unmapped_total': 0,
            'unmapped_count': 0,
            'anomalies': [],
            'micro_expenses': {
                'total': 0,
                'count': 0,
                'description': 'Gastos pequenos que acumulam'
            }
        }
        
        # Gastos sem categoria
        unmapped = expenses[expenses['category_id'].isna() | (expenses['category_id'] == 0)]
        leaks['unmapped_total'] = float(unmapped['amount'].sum())
        leaks['unmapped_count'] = int(len(unmapped))
        
        # Micro-gastos (< R$ 20) que acumulam
        micro = expenses[expenses['amount'] < 20]
        leaks['micro_expenses']['total'] = float(micro['amount'].sum())
        leaks['micro_expenses']['count'] = int(len(micro))
        
        # Detecção de anomalias por categoria
        for cat_id in expenses['category_id'].unique():
            if pd.isna(cat_id) or cat_id == 0:
                continue
            
            cat_expenses = expenses[expenses['category_id'] == cat_id]['amount']
            
            if len(cat_expenses) < 3:
                continue
            
            mean_val = cat_expenses.mean()
            std_val = cat_expenses.std()
            
            # Gastos > 2 desvios padrão da média
            threshold = mean_val + (2 * std_val)
            anomalies_in_cat = expenses[
                (expenses['category_id'] == cat_id) & 
                (expenses['amount'] > threshold)
            ]
            
            for _, row in anomalies_in_cat.iterrows():
                leaks['anomalies'].append({
                    'date': row['date'].strftime('%Y-%m-%d'),
                    'description': row['description'],
                    'amount': float(row['amount']),
                    'category': category_mapping.get(int(cat_id), 'Desconhecida'),
                    'expected_range': f"R$ {mean_val:.2f} ± {std_val:.2f}",
                    'deviation_pct': float(((row['amount'] - mean_val) / mean_val * 100))
                })
        
        return leaks
    
    def analyze_category_trends(self, category_mapping: Dict[int, str]) -> Dict:
        """Analisa tendências por categoria ao longo do tempo"""
        if self.df.empty:
            return {}
        
        expenses = self.df[self.df['type'] == 'expense'].copy()
        
        if expenses.empty:
            return {}
        
        # Agrupar por mês e categoria
        expenses['month_year'] = expenses['date'].dt.to_period('M')
        monthly_by_cat = expenses.groupby(['month_year', 'category_id'])['amount'].sum().reset_index()
        
        trends = {}
        
        for cat_id in expenses['category_id'].unique():
            if pd.isna(cat_id) or cat_id == 0:
                continue
            
            cat_data = monthly_by_cat[monthly_by_cat['category_id'] == cat_id]
            
            if len(cat_data) < 2:
                continue
            
            cat_name = category_mapping.get(int(cat_id), f'Categoria {cat_id}')
            
            amounts = cat_data['amount'].values
            
            # Cálculo de tendência (crescimento/decrescimento)
            if len(amounts) >= 2:
                first_half_avg = amounts[:len(amounts)//2].mean()
                second_half_avg = amounts[len(amounts)//2:].mean()
                
                trend_pct = ((second_half_avg - first_half_avg) / first_half_avg * 100) if first_half_avg > 0 else 0
                
                trends[cat_name] = {
                    'average': float(amounts.mean()),
                    'last_month': float(amounts[-1]),
                    'trend': 'crescente' if trend_pct > 5 else 'decrescente' if trend_pct < -5 else 'estável',
                    'trend_pct': float(trend_pct),
                    'volatility': float(amounts.std() / amounts.mean() * 100) if amounts.mean() > 0 else 0
                }
        
        return trends

class CashFlowProjector:
    """Projetor de fluxo de caixa futuro"""
    
    def __init__(self, transactions: List[Transaction], recurring_expenses: List[Dict]):
        self.transactions = transactions
        self.recurring_expenses = recurring_expenses
    
    def project_next_months(self, months: int = 12, monthly_income: float = 0) -> Dict:
        """Projeta fluxo de caixa para os próximos N meses"""
        
        # Calcular médias históricas
        df = pd.DataFrame([{
            'date': t.date,
            'amount': t.amount,
            'type': t.type
        } for t in self.transactions])
        
        if df.empty:
            return {'months': [], 'critical_months': []}
        
        df['date'] = pd.to_datetime(df['date'])
        df['month_year'] = df['date'].dt.to_period('M')
        
        # Média de despesas variáveis (excluindo recorrentes)
        expenses = df[df['type'] == 'expense']
        avg_variable_expenses = expenses['amount'].mean() if not expenses.empty else 0
        
        # Calcular despesas fixas
        fixed_expenses = sum(r['amount'] for r in self.recurring_expenses)
        
        # Projeção
        projections = []
        current_balance = 0
        today = date.today()
        
        for i in range(months):
            target_date = today + timedelta(days=30 * (i + 1))
            month_name = target_date.strftime('%b/%Y')
            
            # Receitas
            income = monthly_income
            
            # Despesas
            total_expenses = fixed_expenses + abs(avg_variable_expenses)
            
            # Saldo do mês
            month_balance = income - total_expenses
            current_balance += month_balance
            
            projections.append({
                'month': month_name,
                'date': target_date.isoformat(),
                'income': float(income),
                'fixed_expenses': float(fixed_expenses),
                'variable_expenses': float(abs(avg_variable_expenses)),
                'total_expenses': float(total_expenses),
                'month_balance': float(month_balance),
                'cumulative_balance': float(current_balance),
                'status': 'surplus' if month_balance > 0 else 'deficit'
            })
        
        # Identificar meses críticos
        critical_months = [
            p for p in projections 
            if p['cumulative_balance'] < 0 or p['month_balance'] < -500
        ]
        
        return {
            'months': projections,
            'critical_months': critical_months,
            'summary': {
                'avg_monthly_balance': float(np.mean([p['month_balance'] for p in projections])),
                'months_in_deficit': len([p for p in projections if p['month_balance'] < 0]),
                'lowest_balance': float(min([p['cumulative_balance'] for p in projections]))
            }
        }

@router.get("/patterns")
async def get_pattern_analysis(
    months: int = 6,
    db: Session = Depends(lambda: SessionLocal()),
    current_user: User = Depends(get_current_user)
):
    """Retorna análise de padrões temporais de gastos"""
    
    # Buscar transações dos últimos N meses
    start_date = datetime.now() - timedelta(days=30 * months)
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        Transaction.date >= start_date
    ).all()
    
    if not transactions:
        return {
            'has_data': False,
            'message': 'Adicione mais transações para análise de padrões'
        }
    
    # Buscar mapeamento de categorias
    categories = crud.get_categories(db, user_id=current_user.id)
    category_mapping = {cat.id: cat.name for cat in categories}
    
    analyzer = PatternAnalyzer(transactions)
    
    return {
        'has_data': True,
        'period': f'Últimos {months} meses',
        'temporal_patterns': analyzer.analyze_temporal_patterns(),
        'category_trends': analyzer.analyze_category_trends(category_mapping),
        'total_transactions': len(transactions)
    }

@router.get("/leaks")
async def get_leak_analysis(
    months: int = 3,
    db: Session = Depends(lambda: SessionLocal()),
    current_user: User = Depends(get_current_user)
):
    """Detecta vazamentos e gastos anormais"""
    
    start_date = datetime.now() - timedelta(days=30 * months)
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        Transaction.date >= start_date,
        Transaction.type == 'expense'
    ).all()
    
    if not transactions:
        return {
            'has_data': False,
            'message': 'Adicione despesas para análise de vazamentos'
        }
    
    # Buscar mapeamento de categorias
    categories = crud.get_categories(db, user_id=current_user.id)
    category_mapping = {cat.id: cat.name for cat in categories}
    
    analyzer = PatternAnalyzer(transactions)
    leaks = analyzer.detect_leaks(category_mapping)
    
    # Calcular total de despesas
    total_expenses = sum(abs(t.amount) for t in transactions)
    
    return {
        'has_data': True,
        'period': f'Últimos {months} meses',
        'total_expenses': total_expenses,
        'leaks': leaks,
        'leak_percentage': (leaks['unmapped_total'] / total_expenses * 100) if total_expenses > 0 else 0
    }

@router.get("/cashflow-projection")
async def get_cashflow_projection(
    months: int = 12,
    monthly_income: float = 0,
    db: Session = Depends(lambda: SessionLocal()),
    current_user: User = Depends(get_current_user)
):
    """Projeta fluxo de caixa futuro"""
    
    # Buscar histórico de transações
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).all()
    
    # Buscar dívidas (despesas recorrentes)
    debts = crud.get_debts(db, user_id=current_user.id)
    recurring_expenses = [
        {'name': debt.name, 'amount': debt.monthly_payment}
        for debt in debts
    ]
    
    projector = CashFlowProjector(transactions, recurring_expenses)
    projection = projector.project_next_months(months, monthly_income)
    
    return {
        'has_data': True,
        'projection': projection
    }

@router.post("/simulate")
async def simulate_scenario(
    scenario: Dict,
    db: Session = Depends(lambda: SessionLocal()),
    current_user: User = Depends(get_current_user)
):
    """Simula cenário financeiro"""
    
    # Exemplo: {"new_expense": {"name": "Moto", "amount": 400, "months": 60}}
    
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).all()
    
    # Buscar dívidas atuais
    debts = crud.get_debts(db, user_id=current_user.id)
    recurring_expenses = [
        {'name': debt.name, 'amount': debt.monthly_payment}
        for debt in debts
    ]
    
    # Adicionar novo cenário
    if 'new_expense' in scenario:
        recurring_expenses.append({
            'name': scenario['new_expense']['name'],
            'amount': scenario['new_expense']['amount']
        })
    
    monthly_income = scenario.get('monthly_income', 0)
    months = scenario.get('months', 12)
    
    projector = CashFlowProjector(transactions, recurring_expenses)
    projection = projector.project_next_months(months, monthly_income)
    
    return {
        'scenario': scenario,
        'projection': projection,
        'summary': {
            'viable': projection['summary']['months_in_deficit'] == 0,
            'risk_level': 'low' if projection['summary']['months_in_deficit'] == 0 
                         else 'medium' if projection['summary']['months_in_deficit'] <= 3 
                         else 'high'
        }
    }
