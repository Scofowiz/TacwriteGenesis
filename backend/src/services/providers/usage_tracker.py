"""
Provider Usage Tracking Service - T208

Track AI provider usage for billing, analytics, and quota management.
"""

from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from uuid import UUID
from decimal import Decimal

from sqlalchemy import func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.provider_config import ProviderConfig, ProviderUsage, ProviderModel


class UsageTracker:
    """Track and analyze AI provider usage."""
    
    # Pricing per 1K tokens (input/output) for common models
    MODEL_PRICING = {
        'gpt-4o': {'input': 0.005, 'output': 0.015},
        'gpt-4o-mini': {'input': 0.00015, 'output': 0.0006},
        'gpt-4-turbo': {'input': 0.01, 'output': 0.03},
        'gpt-4': {'input': 0.03, 'output': 0.06},
        'gpt-3.5-turbo': {'input': 0.0005, 'output': 0.0015},
        'o1-preview': {'input': 0.015, 'output': 0.06},
        'o1-mini': {'input': 0.003, 'output': 0.012},
        'claude-3-5-sonnet-20241022': {'input': 0.003, 'output': 0.015},
        'claude-3-opus-20240229': {'input': 0.015, 'output': 0.075},
        'claude-3-sonnet-20240229': {'input': 0.003, 'output': 0.015},
        'claude-3-haiku-20240307': {'input': 0.00025, 'output': 0.00125},
        'gemini-2.0-flash-exp': {'input': 0.001, 'output': 0.002},
        'gemini-1.5-pro': {'input': 0.00125, 'output': 0.005},
        'gemini-1.5-flash': {'input': 0.00015, 'output': 0.0006},
    }
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def record_usage(
        self,
        user_id: UUID,
        provider_config_id: UUID,
        model: str,
        operation_type: str,
        prompt_tokens: int,
        completion_tokens: int,
        latency_ms: int,
        success: bool = True,
        error_message: Optional[str] = None,
        document_id: Optional[UUID] = None,
        feature: Optional[str] = None
    ) -> ProviderUsage:
        """
        Record a usage event.
        
        Args:
            user_id: User ID
            provider_config_id: Provider configuration ID
            model: Model name used
            operation_type: Type of operation ('completion', 'chat', 'embedding')
            prompt_tokens: Number of input tokens
            completion_tokens: Number of output tokens
            latency_ms: Request latency in milliseconds
            success: Whether request succeeded
            error_message: Error message if failed
            document_id: Associated document ID
            feature: Feature that made the request
            
        Returns:
            Created usage record
        """
        total_tokens = prompt_tokens + completion_tokens
        estimated_cost = self._calculate_cost(model, prompt_tokens, completion_tokens)
        
        usage = ProviderUsage(
            provider_config_id=provider_config_id,
            user_id=user_id,
            model=model,
            operation_type=operation_type,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
            estimated_cost=estimated_cost,
            latency_ms=latency_ms,
            success=success,
            error_message=error_message,
            document_id=document_id,
            feature=feature
        )
        
        self.db.add(usage)
        
        # Update monthly usage on provider config
        await self._update_monthly_usage(provider_config_id, estimated_cost)
        
        await self.db.commit()
        return usage
    
    def _calculate_cost(self, model: str, prompt_tokens: int, completion_tokens: int) -> float:
        """Calculate estimated cost for token usage."""
        pricing = self.MODEL_PRICING.get(model)
        
        if not pricing:
            return 0.0
        
        input_cost = (prompt_tokens / 1000) * pricing['input']
        output_cost = (completion_tokens / 1000) * pricing['output']
        
        return round(input_cost + output_cost, 6)
    
    async def _update_monthly_usage(self, provider_config_id: UUID, cost: float):
        """Update the monthly usage counter on provider config."""
        config = await self.db.get(ProviderConfig, provider_config_id)
        if config:
            config.current_month_usage = (config.current_month_usage or 0) + cost
    
    async def get_usage_summary(
        self,
        user_id: UUID,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        provider: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Get usage summary for a user.
        
        Args:
            user_id: User ID
            start_date: Start of period (defaults to current month)
            end_date: End of period (defaults to now)
            provider: Optional provider filter
            
        Returns:
            Usage summary with totals and breakdowns
        """
        if not start_date:
            now = datetime.utcnow()
            start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        if not end_date:
            end_date = datetime.utcnow()
        
        # Build query
        query = self.db.query(ProviderUsage).filter(
            and_(
                ProviderUsage.user_id == user_id,
                ProviderUsage.created_at >= start_date,
                ProviderUsage.created_at <= end_date
            )
        )
        
        if provider:
            query = query.join(ProviderConfig).filter(ProviderConfig.provider == provider)
        
        records = await query.all()
        
        # Calculate totals
        total_tokens = sum(r.total_tokens for r in records)
        total_cost = sum(r.estimated_cost for r in records)
        total_requests = len(records)
        successful_requests = len([r for r in records if r.success])
        avg_latency = sum(r.latency_ms for r in records) / len(records) if records else 0
        
        # Breakdown by model
        by_model = {}
        for record in records:
            if record.model not in by_model:
                by_model[record.model] = {
                    'requests': 0,
                    'tokens': 0,
                    'cost': 0.0
                }
            by_model[record.model]['requests'] += 1
            by_model[record.model]['tokens'] += record.total_tokens
            by_model[record.model]['cost'] += record.estimated_cost
        
        # Breakdown by feature
        by_feature = {}
        for record in records:
            feature = record.feature or 'unknown'
            if feature not in by_feature:
                by_feature[feature] = {
                    'requests': 0,
                    'tokens': 0,
                    'cost': 0.0
                }
            by_feature[feature]['requests'] += 1
            by_feature[feature]['tokens'] += record.total_tokens
            by_feature[feature]['cost'] += record.estimated_cost
        
        # Daily breakdown
        daily = {}
        for record in records:
            day = record.created_at.date().isoformat()
            if day not in daily:
                daily[day] = {'requests': 0, 'tokens': 0, 'cost': 0.0}
            daily[day]['requests'] += 1
            daily[day]['tokens'] += record.total_tokens
            daily[day]['cost'] += record.estimated_cost
        
        return {
            'period': {
                'start': start_date.isoformat(),
                'end': end_date.isoformat()
            },
            'totals': {
                'requests': total_requests,
                'successful_requests': successful_requests,
                'success_rate': (successful_requests / total_requests * 100) if total_requests else 0,
                'total_tokens': total_tokens,
                'estimated_cost': round(total_cost, 4),
                'average_latency_ms': round(avg_latency, 2)
            },
            'by_model': by_model,
            'by_feature': by_feature,
            'daily': daily
        }
    
    async def check_budget(self, user_id: UUID, provider: Optional[str] = None) -> Dict[str, Any]:
        """
        Check if user is within budget limits.
        
        Args:
            user_id: User ID
            provider: Optional specific provider
            
        Returns:
            Budget status with warnings
        """
        configs = await self.db.query(ProviderConfig).filter(
            ProviderConfig.user_id == user_id,
            ProviderConfig.is_active == True
        ).all()
        
        if provider:
            configs = [c for c in configs if c.provider == provider]
        
        results = []
        for config in configs:
            if not config.monthly_budget:
                results.append({
                    'provider': config.provider,
                    'has_budget': False,
                    'status': 'no_limit'
                })
                continue
            
            usage_percent = (config.current_month_usage / config.monthly_budget) * 100
            
            status = 'ok'
            if usage_percent >= 100:
                status = 'exceeded'
            elif usage_percent >= 90:
                status = 'critical'
            elif usage_percent >= 75:
                status = 'warning'
            
            results.append({
                'provider': config.provider,
                'has_budget': True,
                'budget': config.monthly_budget,
                'used': config.current_month_usage,
                'remaining': max(0, config.monthly_budget - config.current_month_usage),
                'percent_used': round(usage_percent, 1),
                'status': status
            })
        
        return {
            'providers': results,
            'any_exceeded': any(r['status'] == 'exceeded' for r in results if r.get('has_budget')),
            'any_warning': any(r['status'] in ('warning', 'critical') for r in results if r.get('has_budget'))
        }
    
    async def get_rate_limit_status(
        self,
        user_id: UUID,
        provider_config_id: UUID
    ) -> Dict[str, Any]:
        """
        Check current rate limit status.
        
        Args:
            user_id: User ID
            provider_config_id: Provider config ID
            
        Returns:
            Rate limit status
        """
        config = await self.db.get(ProviderConfig, provider_config_id)
        if not config:
            return {'error': 'Provider config not found'}
        
        # Get requests in last minute
        one_minute_ago = datetime.utcnow() - timedelta(minutes=1)
        
        recent = await self.db.query(ProviderUsage).filter(
            and_(
                ProviderUsage.provider_config_id == provider_config_id,
                ProviderUsage.created_at >= one_minute_ago
            )
        ).all()
        
        requests_last_minute = len(recent)
        tokens_last_minute = sum(r.total_tokens for r in recent)
        
        rpm_limit = config.rate_limit_rpm or float('inf')
        tpm_limit = config.rate_limit_tpm or float('inf')
        
        return {
            'provider': config.provider,
            'requests_per_minute': {
                'current': requests_last_minute,
                'limit': rpm_limit if rpm_limit != float('inf') else None,
                'percent': (requests_last_minute / rpm_limit * 100) if rpm_limit != float('inf') else 0
            },
            'tokens_per_minute': {
                'current': tokens_last_minute,
                'limit': tpm_limit if tpm_limit != float('inf') else None,
                'percent': (tokens_last_minute / tpm_limit * 100) if tpm_limit != float('inf') else 0
            },
            'can_request': requests_last_minute < rpm_limit and tokens_last_minute < tpm_limit
        }
    
    async def reset_monthly_usage(self):
        """Reset monthly usage counters for all providers (run on 1st of month)."""
        await self.db.query(ProviderConfig).update({
            ProviderConfig.current_month_usage: 0.0
        })
        await self.db.commit()
