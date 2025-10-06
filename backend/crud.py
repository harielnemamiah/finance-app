from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timedelta
from typing import List
import models
import schemas

# ==================== USER CRUD ====================

def get_user(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, email: str, password: str, name: str):
    db_user = models.User(email=email, hashed_password=password, name=name)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# ==================== TRANSACTION CRUD ====================

def create_transaction(db: Session, transaction: schemas.TransactionCreate, user_id: int):
    db_transaction = models.Transaction(**transaction.dict(), user_id=user_id)
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

def get_transactions(db: Session, user_id: int, skip: int = 0, limit: int = 100):
    return db.query(models.Transaction)\
        .filter(models.Transaction.user_id == user_id)\
        .order_by(models.Transaction.date.desc())\
        .offset(skip)\
        .limit(limit)\
        .all()

def get_transaction(db: Session, transaction_id: int):
    return db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()

def update_transaction(db: Session, transaction_id: int, transaction: schemas.TransactionCreate):
    db_transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if db_transaction:
        for key, value in transaction.dict().items():
            setattr(db_transaction, key, value)
        db_transaction.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(db_transaction)
    return db_transaction

def delete_transaction(db: Session, transaction_id: int):
    db_transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if db_transaction:
        db.delete(db_transaction)
        db.commit()
    return True

# ==================== CATEGORY CRUD ====================

def create_category(db: Session, category: schemas.CategoryCreate, user_id: int):
    db_category = models.Category(**category.dict(), user_id=user_id)
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category

def get_categories(db: Session, user_id: int):
    return db.query(models.Category).filter(models.Category.user_id == user_id).all()

def get_category(db: Session, category_id: int):
    return db.query(models.Category).filter(models.Category.id == category_id).first()

def update_category(db: Session, category_id: int, category: schemas.CategoryCreate):
    db_category = db.query(models.Category).filter(models.Category.id == category_id).first()
    if db_category:
        for key, value in category.dict().items():
            setattr(db_category, key, value)
        db.commit()
        db.refresh(db_category)
    return db_category

def delete_category(db: Session, category_id: int):
    db_category = db.query(models.Category).filter(models.Category.id == category_id).first()
    if db_category:
        db.delete(db_category)
        db.commit()
    return True

# ==================== GOAL CRUD ====================

def create_goal(db: Session, goal: schemas.GoalCreate, user_id: int):
    db_goal = models.Goal(**goal.dict(), user_id=user_id)
    db.add(db_goal)
    db.commit()
    db.refresh(db_goal)
    return db_goal

def get_goals(db: Session, user_id: int):
    return db.query(models.Goal).filter(models.Goal.user_id == user_id).all()

def get_goal(db: Session, goal_id: int):
    return db.query(models.Goal).filter(models.Goal.id == goal_id).first()

def update_goal(db: Session, goal_id: int, goal: schemas.GoalCreate):
    db_goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if db_goal:
        for key, value in goal.dict().items():
            setattr(db_goal, key, value)
        db_goal.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(db_goal)
    return db_goal

def delete_goal(db: Session, goal_id: int):
    db_goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if db_goal:
        db.delete(db_goal)
        db.commit()
    return True

# ==================== DEBT CRUD ====================

def create_debt(db: Session, debt: schemas.DebtCreate, user_id: int):
    db_debt = models.Debt(**debt.dict(), user_id=user_id)
    db.add(db_debt)
    db.commit()
    db.refresh(db_debt)
    return db_debt

def get_debts(db: Session, user_id: int):
    return db.query(models.Debt).filter(models.Debt.user_id == user_id).all()

def get_debt(db: Session, debt_id: int):
    return db.query(models.Debt).filter(models.Debt.id == debt_id).first()

def update_debt(db: Session, debt_id: int, debt: schemas.DebtCreate):
    db_debt = db.query(models.Debt).filter(models.Debt.id == debt_id).first()
    if db_debt:
        for key, value in debt.dict().items():
            setattr(db_debt, key, value)
        db_debt.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(db_debt)
    return db_debt

def delete_debt(db: Session, debt_id: int):
    db_debt = db.query(models.Debt).filter(models.Debt.id == debt_id).first()
    if db_debt:
        db.delete(db_debt)
        db.commit()
    return True

# ==================== ACCOUNT CRUD ====================

def create_account(db: Session, account: schemas.AccountCreate, user_id: int):
    db_account = models.Account(**account.dict(), user_id=user_id)
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account

def get_accounts(db: Session, user_id: int):
    return db.query(models.Account).filter(models.Account.user_id == user_id).all()

def get_account(db: Session, account_id: int):
    return db.query(models.Account).filter(models.Account.id == account_id).first()

def update_account(db: Session, account_id: int, account: schemas.AccountCreate):
    db_account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if db_account:
        for key, value in account.dict().items():
            setattr(db_account, key, value)
        db_account.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(db_account)
    return db_account

def delete_account(db: Session, account_id: int):
    db_account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if db_account:
        db.delete(db_account)
        db.commit()
    return True

# ==================== ANALYTICS ====================

def get_analytics_summary(db: Session, user_id: int):
    """Get comprehensive analytics summary for the current month"""
    today = datetime.now()
    first_day = today.replace(day=1)
    
    # Get transactions for current month
    transactions = db.query(models.Transaction)\
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.date >= first_day
        ).all()
    
    total_income = sum(t.amount for t in transactions if t.type == 'income')
    total_expense = sum(abs(t.amount) for t in transactions if t.type == 'expense')
    balance = total_income - total_expense
    
    # Get expenses by category
    expenses_by_category = db.query(
        models.Category.name,
        models.Category.icon,
        models.Category.color,
        func.sum(func.abs(models.Transaction.amount)).label('total')
    ).join(models.Transaction)\
     .filter(
         models.Transaction.user_id == user_id,
         models.Transaction.type == 'expense',
         models.Transaction.date >= first_day
     ).group_by(models.Category.id)\
      .order_by(func.sum(func.abs(models.Transaction.amount)).desc())\
      .all()
    
    # Get debts summary
    debts = db.query(models.Debt).filter(models.Debt.user_id == user_id).all()
    total_debt = sum(d.total - d.paid for d in debts)
    monthly_debt_payments = sum(d.monthly_payment for d in debts)
    
    # Get accounts summary
    accounts = db.query(models.Account).filter(models.Account.user_id == user_id).all()
    net_worth = sum(a.balance for a in accounts)
    
    savings_rate = (balance / total_income * 100) if total_income > 0 else 0
    
    return {
        "total_income": total_income,
        "total_expense": total_expense,
        "balance": balance,
        "savings_rate": round(savings_rate, 1),
        "expenses_by_category": [
            {
                "name": cat[0],
                "icon": cat[1],
                "color": cat[2],
                "total": cat[3]
            } for cat in expenses_by_category
        ],
        "total_debt": total_debt,
        "monthly_debt_payments": monthly_debt_payments,
        "net_worth": net_worth
    }

def get_monthly_evolution(db: Session, user_id: int, months: int = 6):
    """Get monthly evolution data for the last N months"""
    result = []
    today = datetime.now()
    
    for i in range(months - 1, -1, -1):
        target_date = today - timedelta(days=30 * i)
        month = target_date.month
        year = target_date.year
        
        transactions = db.query(models.Transaction)\
            .filter(
                models.Transaction.user_id == user_id,
                extract('month', models.Transaction.date) == month,
                extract('year', models.Transaction.date) == year
            ).all()
        
        income = sum(t.amount for t in transactions if t.type == 'income')
        expense = sum(abs(t.amount) for t in transactions if t.type == 'expense')
        
        result.append({
            "month": target_date.strftime('%b %y'),
            "income": income,
            "expense": expense,
            "balance": income - expense
        })
    
    return result