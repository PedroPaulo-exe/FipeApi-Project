const tipo = document.getElementById("tipo") as HTMLSelectElement;
const resultado = document.getElementById("resultado") as HTMLDivElement;

tipo.addEventListener("change", () => {
  resultado.textContent = tipo.value ? `Você escolheu: ${tipo.value}` : "";
});
