package com.projetofipe.demo.model;

public class Modelos {

    public Integer getCodigoModelo() {
        return codigoModelo;
    }

    public void setCodigoModelo(Integer codigoModelo) {
        this.codigoModelo = codigoModelo;
    }

    public String getNomeModelo() {
        return nomeModelo;
    }

    public void setNomeModelo(String nomeModelo) {
        this.nomeModelo = nomeModelo;
    }

    private Integer codigoModelo;
    private String nomeModelo;

    public Modelos(DadosModelo dadosModelo){
        this.nomeModelo = dadosModelo.nomeModelo();
        try{
            this.codigoModelo = Integer.valueOf(dadosModelo.codigoModelo());
        } catch (NumberFormatException e){
            this.codigoModelo = 9999999;
        }
    }

    @Override
    public String toString(){
        return "Cód: " + codigoModelo +
                " Descrição: " + nomeModelo;
    }





}
