# Adicionar no main.py após os outros endpoints

from fastapi import UploadFile, File
from fastapi.responses import StreamingResponse
import json
import io
from datetime import datetime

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

@app.delete("/transactions/delete-all")
async def delete_all_transactions(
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
