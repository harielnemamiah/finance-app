from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import date, datetime

# ==================== USER SCHEMAS ====================

class UserBase(BaseModel):
    email: EmailStr
    name: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== TRANSACTION SCHEMAS ====================

class TransactionBase(BaseModel):
    date: date
    description: str
    amount: float
    type: str  # 'income' or 'expense'
    category_id: Optional[int] = None
    account_id: Optional[int] = None
    tags: Optional[str] = None
    notes: Optional[str] = None

class TransactionCreate(TransactionBase):
    pass

class Transaction(TransactionBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ==================== CATEGORY SCHEMAS ====================

class CategoryBase(BaseModel):
    name: str
    type: str  # 'income' or 'expense'
    color: Optional[str] = "#3b82f6"
    icon: Optional[str] = "📦"

class CategoryCreate(CategoryBase):
    pass

class Category(CategoryBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== GOAL SCHEMAS ====================

class GoalBase(BaseModel):
    name: str
    target: float
    current: Optional[float] = 0
    deadline: date
    priority: Optional[str] = "medium"

class GoalCreate(GoalBase):
    pass

class Goal(GoalBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ==================== DEBT SCHEMAS ====================

class DebtBase(BaseModel):
    name: str
    total: float
    paid: Optional[float] = 0
    installments: int
    current_installment: Optional[int] = 0
    monthly_payment: float
    end_date: date

class DebtCreate(DebtBase):
    pass

class Debt(DebtBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ==================== ACCOUNT SCHEMAS ====================

class AccountBase(BaseModel):
    name: str
    balance: Optional[float] = 0
    type: str  # 'checking', 'savings', 'credit', 'investment'

class AccountCreate(AccountBase):
    pass

class Account(AccountBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
