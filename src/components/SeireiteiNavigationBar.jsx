import React from 'react';
import { SEIREITEI_DIVISIONS } from '../data/seireiteiDivisions';
import { DivisionEmblemIcon } from './DivisionEmblemIcon';

export function SeireiteiNavigationBar({
  activeDivisionId,
  onSelectDivision,
  className = '',
}) {
  // แบ่ง 13 หน่วยเป็น 2 แถว: แถวบน 7 หน่วย (1–7) และแถวล่าง 6 หน่วย (8–13)
  const row1 = SEIREITEI_DIVISIONS.slice(0, 7);
  const row2 = SEIREITEI_DIVISIONS.slice(7, 13);

  const renderDivisionButton = (div) => {
    const isActive = activeDivisionId === div.id;

    // สไตล์แยกตามกลุ่ม 3 สี
    let groupStyles = '';
    if (div.group === 'gold') {
      groupStyles = isActive
        ? 'border-amber-400 bg-amber-950/70 text-amber-200 ring-2 ring-amber-400/70 shadow-[0_0_15px_rgba(245,158,11,0.5)]'
        : 'border-amber-500/50 bg-slate-900/90 hover:bg-amber-950/40 text-amber-300/90 hover:border-amber-400 hover:shadow-[0_0_10px_rgba(245,158,11,0.3)]';
    } else if (div.group === 'red') {
      groupStyles = isActive
        ? 'border-rose-400 bg-rose-950/70 text-rose-200 ring-2 ring-rose-400/70 shadow-[0_0_15px_rgba(244,63,94,0.5)]'
        : 'border-rose-500/50 bg-slate-900/90 hover:bg-rose-950/40 text-rose-300/90 hover:border-rose-400 hover:shadow-[0_0_10px_rgba(244,63,94,0.3)]';
    } else {
      // green / cyan group
      groupStyles = isActive
        ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200 ring-2 ring-emerald-400/70 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
        : 'border-emerald-500/50 bg-slate-900/90 hover:bg-emerald-950/40 text-emerald-300/90 hover:border-emerald-400 hover:shadow-[0_0_10px_rgba(16,185,129,0.3)]';
    }

    return (
      <button
        key={div.id}
        type="button"
        onClick={() => onSelectDivision(div.id)}
        className={`group relative flex-1 min-w-[110px] sm:min-w-[124px] p-2 rounded-xl border transition-all duration-200 text-left flex flex-col justify-between cursor-pointer select-none ${groupStyles}`}
        title={div.id === 1 ? `${div.name}: ${div.title}` : `${div.name}: ${div.title} (หัวหน้าหน่วย: ${div.captain})`}
      >
        {/* Top Tag & Number */}
        <div className="flex items-center justify-between w-full mb-1">
          <span className="w-5 h-5 rounded-md bg-slate-950/80 border border-slate-700/80 flex items-center justify-center text-[10px] font-black text-white shadow-inner">
            {div.number}
          </span>
          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${div.colorClasses.pill}`}>
            {div.id === 1 ? 'สุ่ม/หลอม' : div.badgeText.split('/')[0]}
          </span>
        </div>

        {/* Name & Emblem Icon */}
        <div className="flex items-center gap-1.5 my-0.5">
          <DivisionEmblemIcon divisionId={div.id} className="w-5 h-5 shrink-0 group-hover:scale-110 transition-transform filter drop-shadow" />
          <span className="text-xs font-bold truncate leading-tight">{div.shortName}</span>
        </div>

        {/* Captain & Subtitle */}
        <div className="text-[10px] text-slate-400 truncate opacity-80 group-hover:opacity-100">
          {div.id === 1 ? 'อัญเชิญ • หลอมตัวซ้ำ' : div.captain.split(' ')[0]}
        </div>
      </button>
    );
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Header & Color Group Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black tracking-wide text-slate-200 flex items-center gap-1.5">
            <span className="text-amber-400">⛩️</span> 13 หน่วยพิทักษ์เซเรเทย์ (Gotei 13 Divisions)
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            คลิกเพื่อเปิดหน้าต่างประจำหน่วย
          </span>
        </div>

        {/* 3 Color Groups Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/40 bg-amber-950/20 text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            ทอง: กาชา/กิลด์/ตลาด/Staking (1, 6, 8, 13)
          </span>
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-950/20 text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            แดง/ส้ม: ต่อสู้/บอส (3, 7, 9, 11, 12)
          </span>
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-950/20 text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            เขียว/ฟ้า: ฟาร์ม/วิถีมาร (2, 4, 5, 10)
          </span>
        </div>
      </div>

      {/* Grid 2 แถว: แถวบน 7 หน่วย / แถวล่าง 6 หน่วย */}
      <div className="space-y-2">
        {/* Row 1 (Divisions 1 - 7) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 overflow-x-auto pb-0.5">
          {row1.map(renderDivisionButton)}
        </div>

        {/* Row 2 (Divisions 8 - 13) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 overflow-x-auto pb-0.5">
          {row2.map(renderDivisionButton)}
        </div>
      </div>
    </div>
  );
}
