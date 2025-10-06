from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta
import jwt
from passlib.context import CryptContext
from database import SessionLocal, engine, Base
import models
import schemas
import crud
from analytics_advanced import router as analytics_router
from fastapi import UploadFile, File
from fastapi.responses import StreamingResponse
import json
import io
from datetime import datetime
from dateutil.relativedelta import relativedelta
import statistics

# Criar tabelas
Base.metadata.create_all(bind=engine)

app = FastAPI(title="FinanceControl Pro API", version="1.0.0")
app.include_router(analytics_router)

# Configuração CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Segurança
SECRET_KEY = "seu-secret-key-super-secreto-mude-em-producao"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    # IMPORTANTE: Converter para string
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise credentials_exception
        # Converter para int se vier como string
        user_id = int(user_id)
    except Exception as e:
        print(f"JWT Error: {e}")  # Debug
        raise credentials_exception
    
    user = crud.get_user(db, user_id=user_id)
    if user is None:
        raise credentials_exception
    return user

# ==================== AUTH ENDPOINTS ====================

@app.post("/register", response_model=schemas.User)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_password = get_password_hash(user.password)
    return crud.create_user(db=db, email=user.email, password=hashed_password, name=user.name)

@app.post("/token")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, email=form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    # CRÍTICO: Passar user.id como string
    access_token = create_access_token(data={"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

# ==================== TRANSACTION ENDPOINTS ====================

@app.post("/transactions/", response_model=schemas.Transaction)
def create_transaction(
    transaction: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.create_transaction(db=db, transaction=transaction, user_id=current_user.id)

@app.get("/transactions/", response_model=List[schemas.Transaction])
def read_transactions(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    transactions = crud.get_transactions(db, user_id=current_user.id, skip=skip, limit=limit)
    return transactions

@app.get("/transactions/{transaction_id}", response_model=schemas.Transaction)
def read_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    transaction = crud.get_transaction(db, transaction_id=transaction_id)
    if transaction is None or transaction.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

@app.put("/transactions/{transaction_id}", response_model=schemas.Transaction)
def update_transaction(
    transaction_id: int,
    transaction: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_transaction = crud.get_transaction(db, transaction_id=transaction_id)
    if db_transaction is None or db_transaction.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return crud.update_transaction(db=db, transaction_id=transaction_id, transaction=transaction)

@app.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_transaction = crud.get_transaction(db, transaction_id=transaction_id)
    if db_transaction is None or db_transaction.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Transaction not found")
    crud.delete_transaction(db=db, transaction_id=transaction_id)
    return {"message": "Transaction deleted successfully"}

# ==================== CATEGORY ENDPOINTS ====================

@app.post("/categories/", response_model=schemas.Category)
def create_category(
    category: schemas.CategoryCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.create_category(db=db, category=category, user_id=current_user.id)

@app.get("/categories/", response_model=List[schemas.Category])
def read_categories(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.get_categories(db, user_id=current_user.id)

@app.put("/categories/{category_id}", response_model=schemas.Category)
def update_category(
    category_id: int,
    category: schemas.CategoryCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_category = crud.get_category(db, category_id=category_id)
    if db_category is None or db_category.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Category not found")
    return crud.update_category(db=db, category_id=category_id, category=category)

@app.delete("/categories/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_category = crud.get_category(db, category_id=category_id)
    if db_category is None or db_category.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Category not found")
    crud.delete_category(db=db, category_id=category_id)
    return {"message": "Category deleted successfully"}

# ==================== GOAL ENDPOINTS ====================

@app.post("/goals/", response_model=schemas.Goal)
def create_goal(
    goal: schemas.GoalCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.create_goal(db=db, goal=goal, user_id=current_user.id)

@app.get("/goals/", response_model=List[schemas.Goal])
def read_goals(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.get_goals(db, user_id=current_user.id)

@app.put("/goals/{goal_id}", response_model=schemas.Goal)
def update_goal(
    goal_id: int,
    goal: schemas.GoalCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_goal = crud.get_goal(db, goal_id=goal_id)
    if db_goal is None or db_goal.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    return crud.update_goal(db=db, goal_id=goal_id, goal=goal)

@app.delete("/goals/{goal_id}")
def delete_goal(
    goal_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_goal = crud.get_goal(db, goal_id=goal_id)
    if db_goal is None or db_goal.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    crud.delete_goal(db=db, goal_id=goal_id)
    return {"message": "Goal deleted successfully"}

# ==================== DEBT ENDPOINTS ====================

@app.post("/debts/", response_model=schemas.Debt)
def create_debt(
    debt: schemas.DebtCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.create_debt(db=db, debt=debt, user_id=current_user.id)

@app.get("/debts/", response_model=List[schemas.Debt])
def read_debts(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.get_debts(db, user_id=current_user.id)

@app.put("/debts/{debt_id}", response_model=schemas.Debt)
def update_debt(
    debt_id: int,
    debt: schemas.DebtCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_debt = crud.get_debt(db, debt_id=debt_id)
    if db_debt is None or db_debt.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Debt not found")
    return crud.update_debt(db=db, debt_id=debt_id, debt=debt)

@app.delete("/debts/{debt_id}")
def delete_debt(
    debt_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_debt = crud.get_debt(db, debt_id=debt_id)
    if db_debt is None or db_debt.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Debt not found")
    crud.delete_debt(db=db, debt_id=debt_id)
    return {"message": "Debt deleted successfully"}

# ==================== ACCOUNT ENDPOINTS ====================

@app.post("/accounts/", response_model=schemas.Account)
def create_account(
    account: schemas.AccountCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.create_account(db=db, account=account, user_id=current_user.id)

@app.get("/accounts/", response_model=List[schemas.Account])
def read_accounts(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.get_accounts(db, user_id=current_user.id)

@app.put("/accounts/{account_id}", response_model=schemas.Account)
def update_account(
    account_id: int,
    account: schemas.AccountCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_account = crud.get_account(db, account_id=account_id)
    if db_account is None or db_account.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Account not found")
    return crud.update_account(db=db, account_id=account_id, account=account)

@app.delete("/accounts/{account_id}")
def delete_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_account = crud.get_account(db, account_id=account_id)
    if db_account is None or db_account.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Account not found")
    crud.delete_account(db=db, account_id=account_id)
    return {"message": "Account deleted successfully"}

# ==================== ANALYTICS ENDPOINTS ====================

@app.get("/analytics/summary")
def get_analytics_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.get_analytics_summary(db, user_id=current_user.id)

@app.get("/analytics/monthly-evolution")
def get_monthly_evolution(
    months: int = 6,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return crud.get_monthly_evolution(db, user_id=current_user.id, months=months)

@app.get("/")
def root():
    return {
        "message": "FinanceControl Pro API",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running"
    }

# Adicionar no main.py após os outros endpoints

@app.post("/import/json")
async def import_json(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Importa transações de arquivo JSON"""
    try:
        contents = await file.read()
        data = json.loads(contents)
        
        if not isinstance(data, list):
            raise HTTPException(status_code=400, detail="JSON deve ser uma lista de transações")
        
        imported_count = 0
        skipped_count = 0
        
        for item in data:
            try:
                # Validar campos obrigatórios
                if not all(k in item for k in ['date', 'description', 'amount', 'type']):
                    skipped_count += 1
                    continue
                
                # Buscar ou criar categoria
                category_name = item.get('category', 'Outros')
                category = db.query(models.Category).filter(
                    models.Category.user_id == current_user.id,
                    models.Category.name == category_name
                ).first()
                
                if not category:
                    # Criar categoria automaticamente
                    category = models.Category(
                        name=category_name,
                        type=item['type'],
                        user_id=current_user.id
                    )
                    db.add(category)
                    db.flush()
                
                # Buscar ou usar primeira conta
                account = db.query(models.Account).filter(
                    models.Account.user_id == current_user.id
                ).first()
                
                if not account:
                    # Criar conta padrão
                    account = models.Account(
                        name="Conta Principal",
                        balance=0,
                        type="checking",
                        user_id=current_user.id
                    )
                    db.add(account)
                    db.flush()
                
                # Criar transação
                transaction = models.Transaction(
                    date=datetime.fromisoformat(item['date']).date(),
                    description=item['description'],
                    amount=float(item['amount']),
                    type=item['type'],
                    category_id=category.id,
                    account_id=account.id,
                    tags=item.get('tags', ''),
                    notes=item.get('notes', ''),
                    user_id=current_user.id
                )
                db.add(transaction)
                imported_count += 1
                
            except Exception as e:
                skipped_count += 1
                continue
        
        db.commit()
        
        return {
            "success": True,
            "imported": imported_count,
            "skipped": skipped_count,
            "message": f"{imported_count} transações importadas com sucesso"
        }
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Arquivo JSON inválido")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Erro ao importar: {str(e)}")

@app.get("/export/json")
async def export_json(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Exporta todas as transações para JSON"""
    try:
        transactions = db.query(models.Transaction).filter(
            models.Transaction.user_id == current_user.id
        ).all()
        
        categories = {cat.id: cat.name for cat in db.query(models.Category).filter(
            models.Category.user_id == current_user.id
        ).all()}
        
        data = []
        for t in transactions:
            data.append({
                "date": t.date.isoformat(),
                "description": t.description,
                "amount": t.amount,
                "type": t.type,
                "category": categories.get(t.category_id, "Outros"),
                "tags": t.tags or "",
                "notes": t.notes or ""
            })
        
        # Criar arquivo JSON
        json_str = json.dumps(data, ensure_ascii=False, indent=2)
        
        return StreamingResponse(
            io.BytesIO(json_str.encode('utf-8')),
            media_type="application/json",
            headers={
                "Content-Disposition": f"attachment; filename=financas_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            }
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao exportar: {str(e)}")

@app.delete("/transactions/reset")
async def reset_transactions(
    confirm: bool = False,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Deleta TODAS as transações do usuário (CUIDADO!)"""
    if not confirm:
        raise HTTPException(
            status_code=400, 
            detail="Você deve confirmar a exclusão passando confirm=true"
        )
    
    try:
        deleted_count = db.query(models.Transaction).filter(
            models.Transaction.user_id == current_user.id
        ).delete()
        
        db.commit()
        
        return {
            "success": True,
            "deleted": deleted_count,
            "message": f"{deleted_count} transações deletadas"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Erro ao deletar: {str(e)}")
    
    # Adicionar no main.py ou criar novo arquivo projections.py

from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from datetime import datetime, date, timedelta
from dateutil.relativedelta import relativedelta
from typing import Dict, List, Optional
import statistics

router = APIRouter(prefix="/projections", tags=["Projections & Score"])

# Usar suas funções de dependência
# from main import get_current_user, get_db

@router.post("/cashflow")
async def project_cashflow(
    config: Dict = Body(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Projeta fluxo de caixa futuro
    
    Body esperado:
    {
        "months": 12,
        "monthly_income": 3800,
        "fixed_expenses": [
            {"name": "Aluguel", "amount": 400},
            {"name": "Academia", "amount": 98}
        ],
        "initial_balance": 0
    }
    """
    
    months = config.get('months', 12)
    monthly_income = config.get('monthly_income', 0)
    fixed_expenses = config.get('fixed_expenses', [])
    initial_balance = config.get('initial_balance', 0)
    
    # Buscar histórico de transações para calcular média de gastos variáveis
    start_date = datetime.now() - timedelta(days=90)  # 3 meses
    transactions = db.query(models.Transaction).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.date >= start_date,
        models.Transaction.type == 'expense'
    ).all()
    
    # Calcular despesas fixas
    total_fixed = sum(exp['amount'] for exp in fixed_expenses)
    
    # Calcular média de despesas variáveis (excluindo fixas conhecidas)
    if transactions:
        variable_amounts = [abs(t.amount) for t in transactions]
        avg_variable = statistics.mean(variable_amounts) if variable_amounts else 0
        # Ajustar para mensal (assumindo distribuição uniforme)
        monthly_variable = avg_variable * 30 / 3  # Extrapolação simples
    else:
        monthly_variable = 0
    
    # Projeção mês a mês
    projections = []
    cumulative_balance = initial_balance
    
    for i in range(months):
        month_date = datetime.now() + relativedelta(months=i+1)
        
        income = monthly_income
        fixed = total_fixed
        variable = monthly_variable
        total_expenses = fixed + variable
        
        month_balance = income - total_expenses
        cumulative_balance += month_balance
        
        projections.append({
            'month': month_date.strftime('%b/%Y'),
            'date': month_date.date().isoformat(),
            'income': round(income, 2),
            'fixed_expenses': round(fixed, 2),
            'variable_expenses': round(variable, 2),
            'total_expenses': round(total_expenses, 2),
            'month_balance': round(month_balance, 2),
            'cumulative_balance': round(cumulative_balance, 2),
            'status': 'surplus' if month_balance > 0 else 'deficit'
        })
    
    # Identificar meses críticos
    critical_months = [
        p for p in projections 
        if p['cumulative_balance'] < 0 or p['month_balance'] < -500
    ]
    
    return {
        'projections': projections,
        'critical_months': critical_months,
        'summary': {
            'avg_monthly_balance': round(statistics.mean([p['month_balance'] for p in projections]), 2),
            'total_income': round(monthly_income * months, 2),
            'total_expenses': round(sum(p['total_expenses'] for p in projections), 2),
            'final_balance': round(projections[-1]['cumulative_balance'], 2),
            'months_in_deficit': len([p for p in projections if p['month_balance'] < 0]),
            'lowest_balance': round(min(p['cumulative_balance'] for p in projections), 2),
            'highest_balance': round(max(p['cumulative_balance'] for p in projections), 2)
        }
    }

@router.post("/simulate")
async def simulate_scenario(
    scenario: Dict = Body(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Simula cenário com mudanças
    
    Body esperado:
    {
        "base_config": {...},  // Config base
        "changes": {
            "new_expense": {"name": "Moto", "amount": 400},
            "remove_expense": "Academia",
            "income_change": 500
        }
    }
    """
    
    base_config = scenario.get('base_config', {})
    changes = scenario.get('changes', {})
    
    # Aplicar mudanças
    config_modified = base_config.copy()
    
    if 'new_expense' in changes:
        config_modified.setdefault('fixed_expenses', []).append(changes['new_expense'])
    
    if 'remove_expense' in changes:
        config_modified['fixed_expenses'] = [
            exp for exp in config_modified.get('fixed_expenses', [])
            if exp['name'] != changes['remove_expense']
        ]
    
    if 'income_change' in changes:
        config_modified['monthly_income'] = config_modified.get('monthly_income', 0) + changes['income_change']
    
    # Gerar projeção com mudanças
    # Reusar lógica do endpoint anterior
    result = await project_cashflow(config_modified, db, current_user)
    
    return {
        'scenario': scenario,
        'result': result,
        'impact': {
            'viable': result['summary']['months_in_deficit'] == 0,
            'risk_level': (
                'low' if result['summary']['months_in_deficit'] == 0 
                else 'medium' if result['summary']['months_in_deficit'] <= 3 
                else 'high'
            ),
            'recommendation': _get_recommendation(result)
        }
    }

@router.post("/health-score")
async def calculate_health_score(
    config: Dict = Body(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Calcula score de saúde financeira (0-100)
    
    Body esperado:
    {
        "monthly_income": 3800,
        "monthly_expenses": 2500,
        "total_debt": 5000,
        "monthly_debt_payments": 500,
        "emergency_fund": 1000,
        "investments": 500
    }
    """
    
    monthly_income = config.get('monthly_income', 1)
    monthly_expenses = config.get('monthly_expenses', 0)
    total_debt = config.get('total_debt', 0)
    monthly_debt_payments = config.get('monthly_debt_payments', 0)
    emergency_fund = config.get('emergency_fund', 0)
    investments = config.get('investments', 0)
    
    scores = {}
    
    # 1. Taxa de Poupança (25 pontos)
    savings = monthly_income - monthly_expenses
    savings_rate = (savings / monthly_income * 100) if monthly_income > 0 else 0
    savings_score = min(25, max(0, savings_rate * 1.25))  # 20% = 25 pontos
    
    scores['savings'] = {
        'score': round(savings_score, 1),
        'value': round(savings_rate, 1),
        'max': 25,
        'description': f'Taxa de poupança: {savings_rate:.1f}%',
        'target': '20% ou mais'
    }
    
    # 2. Relação Dívida/Renda (25 pontos)
    debt_ratio = (monthly_debt_payments / monthly_income * 100) if monthly_income > 0 else 0
    debt_score = max(0, 25 - (debt_ratio * 0.833))  # 30% = 0 pontos
    
    scores['debt'] = {
        'score': round(debt_score, 1),
        'value': round(debt_ratio, 1),
        'max': 25,
        'description': f'Dívida/Renda: {debt_ratio:.1f}%',
        'target': 'Menos de 30%'
    }
    
    # 3. Reserva de Emergência (25 pontos)
    months_emergency = (emergency_fund / monthly_expenses) if monthly_expenses > 0 else 0
    emergency_score = min(25, months_emergency * 4.17)  # 6 meses = 25 pontos
    
    scores['emergency'] = {
        'score': round(emergency_score, 1),
        'value': round(months_emergency, 1),
        'max': 25,
        'description': f'Reserva: {months_emergency:.1f} meses',
        'target': '6 meses de despesas'
    }
    
    # 4. Investimentos (25 pontos)
    investment_rate = (investments / monthly_income * 100) if monthly_income > 0 else 0
    investment_score = min(25, investment_rate * 2.5)  # 10% = 25 pontos
    
    scores['investments'] = {
        'score': round(investment_score, 1),
        'value': round(investment_rate, 1),
        'max': 25,
        'description': f'Taxa de investimento: {investment_rate:.1f}%',
        'target': '10% ou mais da renda'
    }
    
    # Score total
    total_score = sum(s['score'] for s in scores.values())
    
    # Classificação
    if total_score >= 80:
        classification = 'Excelente'
        color = 'green'
    elif total_score >= 60:
        classification = 'Boa'
        color = 'blue'
    elif total_score >= 40:
        classification = 'Regular'
        color = 'yellow'
    else:
        classification = 'Precisa Melhorar'
        color = 'red'
    
    return {
        'total_score': round(total_score, 1),
        'classification': classification,
        'color': color,
        'scores': scores,
        'recommendations': _get_health_recommendations(scores, config)
    }

def _get_recommendation(result: Dict) -> str:
    """Gera recomendação baseada no resultado"""
    if result['summary']['months_in_deficit'] == 0:
        return 'Cenário viável. Fluxo de caixa positivo em todos os meses.'
    elif result['summary']['months_in_deficit'] <= 3:
        return 'Atenção: alguns meses no vermelho. Considere reduzir gastos ou aumentar renda.'
    else:
        return 'Cenário de alto risco. Não recomendado sem ajustes significativos.'

def _get_health_recommendations(scores: Dict, config: Dict) -> List[str]:
    """Gera recomendações personalizadas"""
    recs = []
    
    if scores['savings']['score'] < 15:
        recs.append('Aumente sua taxa de poupança para pelo menos 15% da renda')
    
    if scores['debt']['score'] < 15:
        recs.append('Reduza suas dívidas - ideal manter abaixo de 30% da renda')
    
    if scores['emergency']['score'] < 15:
        recs.append('Construa uma reserva de emergência de 3-6 meses de despesas')
    
    if scores['investments']['score'] < 10:
        recs.append('Comece a investir pelo menos 5% da sua renda mensalmente')
    
    if not recs:
        recs.append('Sua saúde financeira está excelente! Continue assim.')
    
    return recs

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
