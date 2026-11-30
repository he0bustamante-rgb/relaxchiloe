import React, { useState } from 'react';
import {
  Calculator,
  TrendingUp,
  DollarSign,
  Calendar,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Server,
  Globe,
} from 'lucide-react';

export const BusinessCalculatorView: React.FC = () => {
  const [vipCount, setVipCount] = useState<number>(60);
  const [vipPriceCLP, setVipPriceCLP] = useState<number>(25000);
  const [extraAutosubesCount, setExtraAutosubesCount] = useState<number>(20);
  const [autosubePriceCLP, setAutosubePriceCLP] = useState<number>(5000);

  // Costos mensuales estimados en CLP:
  const serverCostCLP = 18000; // VPS 4GB RAM + Ubuntu
  const storageCostCLP = 5000; // Cloudflare R2 / S3
  const domainCostCLP = 1000; // NIC Chile prorrateado ($10.990/año)
  const totalExpensesCLP = serverCostCLP + storageCostCLP + domainCostCLP;

  // Ingresos brutos:
  const grossVipRevenueCLP = vipCount * vipPriceCLP;
  const grossAutosubeRevenueCLP = extraAutosubesCount * autosubePriceCLP;
  const totalGrossRevenueCLP = grossVipRevenueCLP + grossAutosubeRevenueCLP;

  // Ganancia neta:
  const netProfitCLP = Math.max(0, totalGrossRevenueCLP - totalExpensesCLP);
  const netProfitUSD = (netProfitCLP / 960).toFixed(0);

  const formatCLP = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Calculator className="w-6 h-6 text-emerald-400" />
          <h1 className="text-3xl font-extrabold text-white">
            Calculadora de Inversión, Costos & Proyección de Ganancias
          </h1>
        </div>
        <p className="text-slate-400 text-sm max-w-3xl leading-relaxed">
          Un portal de clasificados como RelaxChile es uno de los negocios digitales con mayor margen
          operativo (más del 90%), ya que el costo del servidor no aumenta significativamente si tienes
          50 o 500 anunciantes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controls: Sliders Left */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Parámetros de tu Modelo de Negocio
          </h2>

          {/* Slider 1: Anunciantes VIP */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold text-slate-300">
                Cantidad de Anunciantes VIP Activos (Mensuales)
              </label>
              <span className="text-sm font-black text-amber-400 bg-amber-500/10 px-3 py-1 rounded-xl border border-amber-500/20">
                {vipCount} anunciantes
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={300}
              step={5}
              value={vipCount}
              onChange={(e) => setVipCount(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>10 (Comienzo)</span>
              <span>100 (Medio)</span>
              <span>300 (Líder en Chile)</span>
            </div>
          </div>

          {/* Slider 2: Precio por Anuncio VIP */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold text-slate-300">
                Tarifa que cobrarás por Anuncio Destacado VIP (CLP / mes)
              </label>
              <span className="text-sm font-black text-rose-400 bg-rose-500/10 px-3 py-1 rounded-xl border border-rose-500/20">
                {formatCLP(vipPriceCLP)}
              </span>
            </div>
            <input
              type="range"
              min={12000}
              max={45000}
              step={1000}
              value={vipPriceCLP}
              onChange={(e) => setVipPriceCLP(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>$12.000 (Económico)</span>
              <span>$25.000 (Estándar mercado)</span>
              <span>$45.000 (Alta demanda)</span>
            </div>
          </div>

          {/* Slider 3: Autosubes adicionales */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold text-slate-300">
                Micro-pagos: Packs de "Autosube" al primer lugar vendidos al mes
              </label>
              <span className="text-sm font-black text-teal-400 bg-teal-500/10 px-3 py-1 rounded-xl border border-teal-500/20">
                {extraAutosubesCount} packs ({formatCLP(autosubePriceCLP)} c/u)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={150}
              step={5}
              value={extraAutosubesCount}
              onChange={(e) => setExtraAutosubesCount(Number(e.target.value))}
              className="w-full accent-teal-500 cursor-pointer"
            />
          </div>

          {/* Cost Breakdown Table */}
          <div className="pt-4 border-t border-slate-800">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-3 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-slate-400" />
              Costos Fijos Operativos Mensuales (Servidores & Dominio)
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-300 py-1 border-b border-slate-800/60">
                <span>Dominio .CL (NIC Chile)</span>
                <span className="font-mono text-slate-400">{formatCLP(domainCostCLP)} / mes</span>
              </div>
              <div className="flex justify-between text-slate-300 py-1 border-b border-slate-800/60">
                <span>Servidor VPS Cloud (DigitalOcean o Hetzner 4GB RAM)</span>
                <span className="font-mono text-slate-400">{formatCLP(serverCostCLP)} / mes</span>
              </div>
              <div className="flex justify-between text-slate-300 py-1 border-b border-slate-800/60">
                <span>Almacenamiento de Fotos con Watermark (Cloudflare R2)</span>
                <span className="font-mono text-slate-400">{formatCLP(storageCostCLP)} / mes</span>
              </div>
              <div className="flex justify-between text-white font-bold py-1">
                <span>Total Gastos de Infraestructura:</span>
                <span className="font-mono text-rose-400">{formatCLP(totalExpensesCLP)} / mes</span>
              </div>
            </div>
          </div>
        </div>

        {/* Projection Results Right */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="bg-gradient-to-br from-slate-900 to-emerald-950/40 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 inline-block mb-3">
              Rentabilidad Neta Proyectada
            </span>

            <div className="mb-6">
              <span className="text-xs text-slate-400 block mb-1">
                Ganancia Neta Limpia (Mensual)
              </span>
              <div className="text-3xl sm:text-4xl font-black text-emerald-400 tracking-tight">
                {formatCLP(netProfitCLP)}
              </div>
              <span className="text-xs text-emerald-200/80">
                Aproximadamente <strong className="text-white">${netProfitUSD} USD</strong> cada mes
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs mb-6">
              <div className="flex justify-between text-slate-300">
                <span>Ingreso Anuncios VIP:</span>
                <span className="font-bold text-white">{formatCLP(grossVipRevenueCLP)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Ingreso Micro-pagos Autosube:</span>
                <span className="font-bold text-white">{formatCLP(grossAutosubeRevenueCLP)}</span>
              </div>
              <div className="flex justify-between text-slate-400 border-t border-slate-800 pt-1.5">
                <span>Menos costos de servidor:</span>
                <span className="text-rose-400">-{formatCLP(totalExpensesCLP)}</span>
              </div>
            </div>

            <div className="text-xs text-slate-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Margen de ganancia neto estimado:{' '}
                <strong className="text-white">
                  {((netProfitCLP / (totalGrossRevenueCLP || 1)) * 100).toFixed(1)}%
                </strong>
              </span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-2">
              Proyección Anualizada (12 Meses)
            </h3>
            <div className="text-2xl font-extrabold text-amber-300 mb-1">
              {formatCLP(netProfitCLP * 12)} CLP
            </div>
            <p className="text-xs text-slate-400">
              Manteniendo una base promedio de {vipCount} anunciantes activos durante todo el año.
            </p>
          </div>
        </div>
      </div>

      {/* 4-Week Launch Roadmap */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white mb-2">
          Roadmap Paso a Paso: Cómo Lanzar tu Portal en 4 Semanas
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mb-6">
          Si decides construir un portal similar a RelaxChile, esta es la secuencia recomendada para no cometer errores legales ni técnicos:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm mb-3">
              1
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Semana 1: Infraestructura</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Registrar dominio .cl en NIC Chile o internacional. Configurar Cloudflare con protección anti-DDoS y servidor VPS Ubuntu con PostgreSQL.
            </p>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm mb-3">
              2
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Semana 2: Frontend & Fotos</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Construir la interfaz mobile-first con React o Next.js, selector de comunas chilenas y sistema automatizado de marcas de agua para las fotos.
            </p>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-sm mb-3">
              3
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Semana 3: Pagos & WhatsApp</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Integrar la pasarela de pago (Flow.cl / Cripto) para los planes VIP, botón de WhatsApp con tracking y panel de moderación +18.
            </p>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm mb-3">
              4
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Semana 4: Captación Inicial</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ofrecer 1 mes de publicación VIP gratuita a las primeras 30 anunciantes independientes de Santiago para poblar el catálogo y comenzar a rankear en Google.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
