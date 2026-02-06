/**
 * ProductCard - product thumbnail for grid
 */
import React from 'react';
import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  return (
    <div style={styles.card}>
      <Link to={`/products/${product.id}`} style={styles.link}>
        <div style={styles.imageContainer}>
          {product.image_url ? (
            <img 
              src={product.image_url} 
              alt={product.name} 
              style={styles.image}
            />
          ) : (
            <div style={styles.placeholder}>
              {product.name?.charAt(0) || '?'}
            </div>
          )}
        </div>
        <h3 style={styles.name}>{product.name}</h3>
        <div style={styles.price}>${product.price}</div>
      </Link>
    </div>
  );
}

const styles = {
  card: {
    border: '1px solid #ddd',
    borderRadius: 8,
    padding: 16,
    background: '#fff',
  },
  link: {
    textDecoration: 'none',
    color: '#111',
  },
  imageContainer: {
    height: 120,
    borderRadius: 4,
    marginBottom: 12,
    overflow: 'hidden',
    background: '#f0f0f0',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  placeholder: {
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 32,
    color: '#999',
    fontWeight: 300,
  },
  name: {
    margin: 0,
    fontSize: 16,
  },
  price: {
    marginTop: 8,
    fontWeight: 'bold',
    fontSize: 18,
  },
};
