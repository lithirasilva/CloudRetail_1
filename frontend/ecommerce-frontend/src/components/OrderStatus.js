/**
 * OrderStatus - displays order status with polling support
 * Status flow: CREATED -> CONFIRMED -> SHIPPED -> DELIVERED
 */
import React from 'react';

const STATUSES = ['CREATED', 'CONFIRMED', 'SHIPPED', 'DELIVERED'];

export default function OrderStatus({ status }) {
  const idx = STATUSES.indexOf(status) >= 0 ? STATUSES.indexOf(status) : 0;

  return (
    <div style={styles.wrap}>
      <div style={styles.bar}>
        <div
          style={{
            ...styles.fill,
            width: `${((idx + 1) / STATUSES.length) * 100}%`,
          }}
        />
      </div>
      <div style={styles.labels}>
        {STATUSES.map((s, i) => (
          <span
            key={s}
            style={{
              ...styles.label,
              ...(i <= idx ? styles.active : {}),
            }}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

const styles = {
  wrap: { marginTop: 12 },
  bar: {
    height: 8,
    background: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    background: '#232f3e',
    transition: 'width 0.3s',
  },
  labels: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 8,
    fontSize: 12,
  },
  label: { color: '#999' },
  active: { color: '#111', fontWeight: 'bold' },
};
