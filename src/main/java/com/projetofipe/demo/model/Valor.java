package com.projetofipe.demo.model;

import com.fasterxml.jackson.annotation.JsonAlias;

public class Valor {
    public String valorCarro;
    public String marcaCarro;
    public String modeloCarr;
    public String anomodeloCarro;
    public String combustivelCarro;


    public String getModeloCarr() {
        return modeloCarr;
    }

    public void setModeloCarr(String modeloCarr) {
        this.modeloCarr = modeloCarr;
    }

    public String getCombustivelCarro() {
        return combustivelCarro;
    }

    public void setCombustivelCarro(String combustivelCarro) {
        this.combustivelCarro = combustivelCarro;
    }

    public String getAnomodeloCarro() {
        return anomodeloCarro;
    }

    public void setAnomodeloCarro(String anomodeloCarro) {
        this.anomodeloCarro = anomodeloCarro;
    }

    public String getValorCarro() {
        return valorCarro;
    }

    public void setValorCarro(String valorCarro) {
        this.valorCarro = valorCarro;
    }

    public String getMarcaCarro() {
        return marcaCarro;
    }

    public void setMarcaCarro(String marcaCarro) {
        this.marcaCarro = marcaCarro;
    }

}