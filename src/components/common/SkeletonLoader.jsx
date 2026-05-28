import React from 'react';
import './SkeletonLoader.css';

export const MenuSkeleton = () => (
    <div className="skeleton-container">
        <div className="skeleton-header"></div>
        <div className="skeleton-bars">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton-bar"></div>)}
        </div>
        <div className="skeleton-grid">
            {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="skeleton-card">
                    <div className="skeleton-img"></div>
                    <div className="skeleton-text"></div>
                    <div className="skeleton-price"></div>
                </div>
            ))}
        </div>
    </div>
);

export const TableSkeleton = () => (
    <div className="skeleton-tables">
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="skeleton-table"></div>
        ))}
    </div>
);

export const OrderSkeleton = () => (
    <div className="skeleton-orders">
        {[1, 2, 3].map(i => (
            <div key={i} className="skeleton-order-card">
                <div className="skeleton-order-header"></div>
                <div className="skeleton-order-items">
                    <div className="skeleton-item"></div>
                    <div className="skeleton-item"></div>
                </div>
            </div>
        ))}
    </div>
);