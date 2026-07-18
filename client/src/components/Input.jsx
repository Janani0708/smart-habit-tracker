function Input({ type = 'text', name, placeholder, value, onChange, as = 'input', children }) {
  const className = 'input';

  if (as === 'select') {
    return (
      <select name={name} value={value} onChange={onChange} className={className}>
        {children}
      </select>
    );
  }

  return (
    <input
      type={type}
      name={name}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      className={className}
    />
  );
}

export default Input;
