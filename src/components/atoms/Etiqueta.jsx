function Etiqueta(props) {
  const texto = props.texto;
  const variante = props.variante === undefined
    ? "secondary"
    : props.variante;
  return (
    <span className={`badge bg-${variante} rounded-pill px-3 py-2`}>
      {texto}
    </span>
  );
}

export default Etiqueta;