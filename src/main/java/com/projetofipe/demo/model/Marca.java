package com.projetofipe.demo.model;

public class Marca {
    private Integer codigo;
    private String marca;

        public Integer getCodigo() {
            return codigo;
        }

        public void setCodigo(Integer codigo) {
            this.codigo = codigo;
        }

        public String getMarca() {
            return marca;
        }

        public void setMarca(String marca) {
            this.marca = marca;
        }
        public Marca(DadosMarca dadosMarca) {
            this.marca = dadosMarca.marca();
            try {
                this.codigo = Integer.valueOf(dadosMarca.codigo());
            } catch (NumberFormatException e) {
                this.codigo = 99999;
            }
        }

        @Override
        public String toString(){
            return "Cód: " + codigo +
                   " Descrição: " + marca;
        }



}
