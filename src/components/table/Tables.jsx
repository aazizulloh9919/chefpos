import React, { useState, useEffect, useRef } from "react";
import "./Tables.css";
import { supabase } from "../../base/supabaseClient";
import { QRCodeCanvas } from "qrcode.react";
import { FaQrcode } from "react-icons/fa";
import { useTranslation } from "react-i18next";

const Tables = ({ onTableSelect, selectedTable: externalSelectedTable, restaurantId }) => {
    const { t } = useTranslation();
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState(externalSelectedTable);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTableSeats, setNewTableSeats] = useState(4);
    const [newTableNumber, setNewTableNumber] = useState(1);
    const [loading, setLoading] = useState(true);
    const [containerWidth, setContainerWidth] = useState(1200);
    const [draggedTable, setDraggedTable] = useState(null);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const containerRef = useRef(null);

    const [showBandModal, setShowBandModal] = useState(false);
    const [bandTable, setBandTable] = useState(null);
    const [guestCount, setGuestCount] = useState(1);
    const [customerName, setCustomerName] = useState("");
    const [showFreeConfirmModal, setShowFreeConfirmModal] = useState(false);
    const [tableToFree, setTableToFree] = useState(null);
    const [showQRModal, setShowQRModal] = useState(false);
    const [qrTable, setQrTable] = useState(null);

    useEffect(() => {
        if (restaurantId) {
            fetchTables();
        }
        const updateWidth = () => {
            if (containerRef.current) {
                setContainerWidth(containerRef.current.clientWidth);
            }
        };
        updateWidth();
        window.addEventListener('resize', updateWidth);
        return () => window.removeEventListener('resize', updateWidth);
    }, [restaurantId]);

    const fetchTables = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('tables')
                .select('*')
                .eq('restaurant_id', restaurantId)
                .order('number', { ascending: true });
            if (error) throw error;
            
            const tablesWithPositions = data.map((table, index) => ({
                ...table,
                position: table.position || getDefaultPosition(index)
            }));
            setTables(tablesWithPositions);
            
            if (data && data.length > 0) {
                const maxNumber = Math.max(...data.map(t => t.number));
                setNewTableNumber(maxNumber + 1);
            } else {
                setNewTableNumber(1);
            }
        } catch (error) {
            console.error('Error fetching tables:', error);
        } finally {
            setLoading(false);
        }
    };

    const getDefaultPosition = (index) => {
        const tableWidth = 200;
        const columns = Math.max(1, Math.floor(containerWidth / (tableWidth + 20)));
        return {
            x: (index % columns) * (tableWidth + 20),
            y: Math.floor(index / columns) * 220
        };
    };

    const getStatusColor = (status) => {
        if (status === "occupied") return "band";
        if (status === "reserved") return "rezerv";
        return "bosh";
    };

    const getStatusText = (status) => {
        if (status === "occupied") return "Занят";
        if (status === "reserved") return "Забронирован";
        return "Свободен";
    };

    const handleTableClick = (table) => {
        if (table.status === 'occupied') {
            openFreeConfirmModal(table);
        } else {
            setSelectedTable(table);
            if (onTableSelect) onTableSelect(table);
        }
    };

    const changeStatus = async (id, newStatus) => {
        try {
            console.log("Меняем статус стола ID:", id, "на:", newStatus);
            
            const { data, error } = await supabase
                .from('tables')
                .update({ status: newStatus })
                .eq('id', id)
                .select();
            
            if (error) {
                console.error("Ошибка Supabase:", error);
                throw error;
            }
            
            console.log("Результат обновления:", data);
            
            await fetchTables();
            setSelectedTable(null);
            
        } catch (error) {
            console.error('Error changing status:', error);
            alert('Ошибка изменения статуса: ' + error.message);
        }
    };

    const openBandModal = (table) => {
        setBandTable(table);
        setGuestCount(1);
        setCustomerName("");
        setShowBandModal(true);
    };

    const confirmBand = async () => {
        if (!bandTable) return;
        
        // Сначала меняем статус стола на occupied
        await changeStatus(bandTable.id, "occupied");
        setShowBandModal(false);
        setSelectedTable(null);
        setBandTable(null);
        
        // Затем перенаправляем в меню
        if (onTableSelect) {
            onTableSelect(bandTable);
        }
    };

    const openFreeConfirmModal = (table) => {
        setTableToFree(table);
        setShowFreeConfirmModal(true);
    };

    const confirmFree = async () => {
        if (tableToFree) {
            await changeStatus(tableToFree.id, "free");
            setShowFreeConfirmModal(false);
            setTableToFree(null);
            setSelectedTable(null);
        }
    };

    const addNewTable = async () => {
        if (!restaurantId) {
            alert("Ошибка: ресторан не найден");
            return;
        }
        
        if (!newTableNumber || newTableNumber <= 0) {
            alert("Введите корректный номер стола");
            return;
        }
        
        const existingTable = tables.find(t => t.number === newTableNumber);
        if (existingTable) {
            alert(`Стол №${newTableNumber} уже существует!`);
            return;
        }
        
        try {
            const newTable = {
                restaurant_id: restaurantId,
                number: newTableNumber,
                seats: newTableSeats,
                status: 'free',
                position: getDefaultPosition(tables.length)
            };
            
            const { error } = await supabase
                .from('tables')
                .insert([newTable]);
                
            if (error) throw error;
            
            alert(`✅ Стол №${newTableNumber} успешно добавлен!`);
            await fetchTables();
            setShowAddModal(false);
            setNewTableSeats(4);
        } catch (error) {
            console.error('Error adding table:', error);
            alert(`Ошибка добавления стола: ${error.message}`);
        }
    };

    const deleteTable = async (id, e) => {
        e.stopPropagation();
        if (tables.length <= 1) {
            alert("Нельзя удалить последний стол");
            return;
        }
        const tableToDelete = tables.find(t => t.id === id);
        if (tableToDelete.status === 'occupied') {
            alert("Нельзя удалить занятый стол");
            return;
        }
        if (!window.confirm(`Удалить стол №${tableToDelete.number}?`)) return;
        
        try {
            const { error } = await supabase
                .from('tables')
                .delete()
                .eq('id', id);
            if (error) throw error;
            await fetchTables();
            setSelectedTable(null);
        } catch (error) {
            console.error('Error deleting table:', error);
            alert("Ошибка удаления стола");
        }
    };

    const resetPositions = async () => {
        const resetTables = tables.map((table, index) => ({
            ...table,
            position: getDefaultPosition(index)
        }));
        for (const table of resetTables) {
            await supabase
                .from('tables')
                .update({ position: table.position })
                .eq('id', table.id);
        }
        setTables(resetTables);
    };

    const freeAllTables = async () => {
        const occupiedOrReserved = tables.filter(t => t.status !== 'free').length;
        if (occupiedOrReserved === 0) {
            alert("Все столы уже свободны");
            return;
        }
        if (!window.confirm(`Освободить все столы (${occupiedOrReserved} шт.)?`)) {
            return;
        }
        try {
            for (const table of tables) {
                if (table.status !== 'free') {
                    await supabase
                        .from('tables')
                        .update({ status: 'free' })
                        .eq('id', table.id);
                }
            }
            await fetchTables();
            setSelectedTable(null);
            alert("Все столы освобождены");
        } catch (error) {
            console.error('Error freeing all tables:', error);
            alert("Ошибка");
        }
    };

    const handleDragStart = (e, table) => {
        e.dataTransfer.setData('text/plain', table.id);
        e.dataTransfer.effectAllowed = 'move';
        setDraggedTable(table);
        const rect = e.target.getBoundingClientRect();
        setDragOffset({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        });
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        const tableId = parseInt(e.dataTransfer.getData('text/plain'));
        const draggedTableItem = tables.find(t => t.id === tableId);
        if (!draggedTableItem) return;
        const containerRect = containerRef.current.getBoundingClientRect();
        let newX = e.clientX - containerRect.left - dragOffset.x;
        let newY = e.clientY - containerRect.top - dragOffset.y;
        newX = Math.max(0, Math.min(newX, containerRect.width - 180));
        newY = Math.max(0, Math.min(newY, containerRect.height - 160));
        const updatedTable = {
            ...draggedTableItem,
            position: { x: newX, y: newY }
        };
        const { error } = await supabase
            .from('tables')
            .update({ position: updatedTable.position })
            .eq('id', tableId);
        if (error) {
            console.error('Error updating position:', error);
            return;
        }
        setTables(tables.map(t => t.id === tableId ? updatedTable : t));
        setDraggedTable(null);
    };

    if (loading) {
        return (
            <div className="tables-page">
                <div style={{ textAlign: 'center', padding: '50px' }}>
                    <div className="spinner"></div>
                    <p>Загрузка столов...</p>
                </div>
            </div>
        );
    }

    if (!restaurantId) {
        return (
            <div className="tables-page">
                <div style={{ textAlign: 'center', padding: '50px', color: '#e74c3c' }}>
                    <p>Ошибка: Ресторан не найден. Пожалуйста, перезагрузите страницу.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="tables-page">
            <div className="header-section">
                <div className="titlee-area">
                    <h1>Управление столами</h1>
                    <p className="subtitle">Добавляйте, редактируйте и управляйте столами</p>
                </div>
                <div className="header-buttons">
                    <button className="add-table-btn" onClick={() => setShowAddModal(true)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 5v14M5 12h14" />
                        </svg>
                        Добавить стол
                    </button>
                    {selectedTable && selectedTable.status !== 'free' && (
                        <button className="free-selected-btn" onClick={() => openFreeConfirmModal(selectedTable)}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M20 6L9 17l-5-5" />
                            </svg>
                            Освободить выбранный
                        </button>
                    )}
                    <button className="reset-btn" onClick={resetPositions}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        Сбросить позиции
                    </button>
                    <button className="reset-btn" onClick={freeAllTables}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                        Освободить все
                    </button>
                </div>
            </div>

            <div className="stats-row">
                <div className="stat-card"><span className="stat-value">{tables.length}</span><span className="stat-label">Всего столов</span></div>
                <div className="stat-card"><span className="stat-value">{tables.filter(t => t.status === "free").length}</span><span className="stat-label">Свободны</span></div>
                <div className="stat-card"><span className="stat-value">{tables.filter(t => t.status === "occupied").length}</span><span className="stat-label">Заняты</span></div>
                <div className="stat-card"><span className="stat-value">{tables.filter(t => t.status === "reserved").length}</span><span className="stat-label">Забронированы</span></div>
            </div>

            <div className="tables-container"
                ref={containerRef}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                style={{
                    minHeight: '600px',
                    height: `${Math.max(600, Math.ceil(tables.length / 4) * 220 + 100)}px`,
                    position: 'relative'
                }}>
                {tables.map(table => (
                    <div key={table.id}
                        className={`table-card ${getStatusColor(table.status)} ${draggedTable?.id === table.id ? 'dragging' : ''}`}
                        style={{
                            position: 'absolute',
                            left: `${table.position?.x || 0}px`,
                            top: `${table.position?.y || 0}px`,
                            width: '180px',
                            cursor: 'grab'
                        }}
                        draggable={true}
                        onDragStart={(e) => handleDragStart(e, table)}
                        onClick={() => handleTableClick(table)}>
                        <button className="delete-table-btn" onClick={(e) => deleteTable(table.id, e)}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                        </button>
                        <button
                            className="qr-table-btn"
                            onClick={(e) => {
                                e.stopPropagation();
                                setQrTable(table);
                                setShowQRModal(true);
                            }}
                        >
                            <FaQrcode />
                        </button>
                        <div className="table-number">{table.number}</div>
                        <div className="table-info">
                            <span className="seats">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 12c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                </svg>
                                {table.seats}
                            </span>
                            <span className={`status-badge ${getStatusColor(table.status)}`}>
                                {getStatusText(table.status)}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Модалка добавления стола */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal add-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>➕ Добавить стол</h2>
                            <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Номер стола *</label>
                                <input
                                    type="number"
                                    value={newTableNumber}
                                    onChange={(e) => setNewTableNumber(parseInt(e.target.value) || 1)}
                                    placeholder="Введите номер стола"
                                    min="1"
                                    autoFocus
                                />
                                <small>Номер должен быть уникальным</small>
                            </div>
                            <div className="form-group">
                                <label>Количество мест</label>
                                <div className="seats-selector">
                                    {[2, 4, 6, 8, 10, 12].map(seats => (
                                        <button
                                            key={seats}
                                            type="button"
                                            className={`seat-option ${newTableSeats === seats ? 'active' : ''}`}
                                            onClick={() => setNewTableSeats(seats)}>
                                            {seats} 👥
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={() => setShowAddModal(false)}>Отмена</button>
                            <button className="confirm-btn" onClick={addNewTable}>✅ Добавить стол</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Модалка для занятия стола */}
            {showBandModal && bandTable && (
                <div className="modal-overlay" onClick={() => setShowBandModal(false)}>
                    <div className="modal add-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Стол №{bandTable.number} – Занять стол</h2>
                            <button className="modal-close" onClick={() => setShowBandModal(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Количество гостей (макс. {bandTable.seats})</label>
                                <input
                                    type="number"
                                    min="1"
                                    max={bandTable.seats}
                                    value={guestCount}
                                    onChange={(e) => setGuestCount(Math.min(bandTable.seats, Math.max(1, parseInt(e.target.value) || 1)))}
                                />
                            </div>
                            <div className="form-group">
                                <label>Имя гостя (необязательно)</label>
                                <input
                                    type="text"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    placeholder="Введите имя гостя"
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={() => setShowBandModal(false)}>Отмена</button>
                            <button className="confirm-btn" onClick={confirmBand}>Занять стол и перейти в меню</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Модалка подтверждения освобождения */}
            {showFreeConfirmModal && tableToFree && (
                <div className="modal-overlay" onClick={() => setShowFreeConfirmModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Освободить стол</h2>
                            <button className="modal-close" onClick={() => setShowFreeConfirmModal(false)}>×</button>
                        </div>
                        <div className="modal-body" style={{ textAlign: 'center', padding: '20px' }}>
                            <p>Освободить стол №{tableToFree.number}?</p>
                            <p>{getStatusText(tableToFree.status)} • {tableToFree.seats} мест</p>
                        </div>
                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={() => setShowFreeConfirmModal(false)}>Нет</button>
                            <button className="confirm-btn" style={{ background: '#dc2626' }} onClick={confirmFree}>
                                Да, освободить
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Модалка с QR кодом */}
            {showQRModal && qrTable && (
                <div className="modal-overlay" onClick={() => setShowQRModal(false)}>
                    <div className="modal qr-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>📱 QR-код для стола №{qrTable.number}</h2>
                            <button className="modal-close" onClick={() => setShowQRModal(false)}>×</button>
                        </div>
                        <div className="modal-body" style={{ textAlign: 'center', padding: '30px' }}>
                            <div style={{
                                background: 'white',
                                padding: '20px',
                                borderRadius: '12px',
                                display: 'inline-block',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                            }}>
                                <QRCodeCanvas
                                    value={`${window.location.origin}?table=${qrTable.number}`}
                                    size={200}
                                    level="H"
                                    includeMargin={true}
                                />
                            </div>
                            <p>📍 Стол №{qrTable.number}<br />Гости могут отсканировать этот QR-код</p>
                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <button className="download-qr-btn" onClick={() => {
                                    const canvas = document.querySelector('.qr-modal canvas');
                                    if (canvas) {
                                        const link = document.createElement('a');
                                        link.download = `table-${qrTable.number}-qr.png`;
                                        link.href = canvas.toDataURL();
                                        link.click();
                                    }
                                }}>
                                    📥 Скачать QR-код
                                </button>
                                <button className="copy-link-btn" onClick={() => {
                                    const link = `${window.location.origin}?table=${qrTable.number}`;
                                    navigator.clipboard.writeText(link);
                                    alert("Ссылка скопирована!");
                                }}>
                                    📋 Скопировать ссылку
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tables;