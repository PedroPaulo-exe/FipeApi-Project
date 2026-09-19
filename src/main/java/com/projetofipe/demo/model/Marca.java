package com.projetofipe.demo.model;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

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
//
//    public Episodio(Integer numeroTemporada, DadosEpisodio dadosEpisodio) {
//        this.temporada = numeroTemporada;
//        this.titulo = dadosEpisodio.titulo();
//        this.numeroEpisodio = dadosEpisodio.numero();
//
//        try {
//            this.avaliacao = Double.valueOf(dadosEpisodio.avaliacao());
//        } catch (NumberFormatException ex) {
//            this.avaliacao = 0.0;
//        }
//
//        try {
//            this.dataLancamento = LocalDate.parse(dadosEpisodio.dataLancamento());
//        } catch (DateTimeParseException ex) {
//            this.dataLancamento = null;
//        }
//    }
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
