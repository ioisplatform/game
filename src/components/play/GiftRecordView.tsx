import React, { useMemo, useState } from 'react';
import { ChevronLeft, Gift } from 'lucide-react';
import { ReceivedGiftRecord, SentGiftRecord } from '../../types/playHub';
import { IoisCoin3D } from './IoisCoin3D';
import giftRecordBg from '../../assets/images/gift_record_bg_1798085386055.jpg';

interface GiftRecordViewProps {
  onBack: () => void;
  userName: string;
  userPhotoUrl?: string;
  sentRecords: SentGiftRecord[];
  receivedRecords: ReceivedGiftRecord[];
}

const FALLBACK_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#bae6fd"/><circle cx="40" cy="30" r="14" fill="#334155"/><path d="M16 70c2-16 14-24 24-24s22 8 24 24" fill="#1e293b"/></svg>'
  );

export const GiftRecordView: React.FC<GiftRecordViewProps> = ({
  onBack,
  userName,
  userPhotoUrl,
  sentRecords,
  receivedRecords,
}) => {
  const [recordTab, setRecordTab] = useState<'sent' | 'received'>('sent');

  const threeMonthsAgoMs = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const sentLast3Months = useMemo(
    () => sentRecords.filter((r) => new Date(r.sentAt).getTime() >= threeMonthsAgoMs).length,
    [sentRecords, threeMonthsAgoMs]
  );
  const receivedLast3Months = useMemo(
    () => receivedRecords.filter((r) => new Date(r.sentAt).getTime() >= threeMonthsAgoMs).length,
    [receivedRecords, threeMonthsAgoMs]
  );

  const activeList = recordTab === 'sent' ? sentRecords : receivedRecords;
  const activeCount = recordTab === 'sent' ? sentLast3Months : receivedLast3Months;

  return (
    <div className="relative flex flex-col h-full bg-[#121326] text-white overflow-hidden">
      {/* Aurora Backdrop Header */}
      <div className="relative shrink-0 overflow-hidden">
        <img
          src={giftRecordBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-95 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#121326]/30 via-transparent to-[#121326]" />

        {/* Top Bar */}
        <div className="relative z-10 px-3 pt-2.5 pb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Gift Wall"
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-[16px] font-bold text-white tracking-tight">Gift Record</h2>
          <div className="w-10 h-10" aria-hidden="true" />
        </div>

        {/* User Profile Row */}
        <div className="relative z-10 px-5 pt-4 pb-6 flex items-center gap-3.5">
          <img
            src={userPhotoUrl?.trim() || FALLBACK_AVATAR}
            alt={userName}
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_AVATAR) {
                e.currentTarget.src = FALLBACK_AVATAR;
              }
            }}
            className="w-14 h-14 rounded-full object-cover object-top border-2 border-white/25 bg-sky-200 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[16px] font-extrabold text-white truncate">{userName}</div>
            <p className="text-[12px] text-slate-300 mt-0.5 tabular-nums">
              You&apos;ve {recordTab === 'sent' ? 'sent' : 'received'}{' '}
              <span className="font-extrabold text-[#ff5c77]">{activeCount}</span>{' '}
              {activeCount === 1 ? 'gift' : 'gifts'} in the past 3 months
            </p>
          </div>
        </div>
      </div>

      {/* Rounded Dark History Sheet */}
      <div className="relative z-10 flex-1 flex flex-col bg-[#1e1f34] rounded-t-[28px] border-t border-white/[0.06] overflow-hidden">
        {/* Clean Sent / Received Toggle */}
        <div className="px-5 pt-4 pb-2 flex items-center gap-5 border-b border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={() => setRecordTab('sent')}
            className={`relative pb-2 text-[13px] transition cursor-pointer whitespace-nowrap ${
              recordTab === 'sent' ? 'font-bold text-white' : 'font-medium text-slate-400 hover:text-slate-200'
            }`}
          >
            Sent ({sentRecords.length})
            {recordTab === 'sent' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-[#ff5c77]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setRecordTab('received')}
            className={`relative pb-2 text-[13px] transition cursor-pointer whitespace-nowrap ${
              recordTab === 'received' ? 'font-bold text-white' : 'font-medium text-slate-400 hover:text-slate-200'
            }`}
          >
            Received ({receivedRecords.length})
            {recordTab === 'received' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-[#ff5c77]" />
            )}
          </button>
        </div>

        {/* Records List */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 space-y-2">
          {activeList.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-3">
                <Gift className="w-7 h-7 text-slate-500" />
              </div>
              <p className="text-[13.5px] font-semibold text-slate-300">
                No {recordTab === 'sent' ? 'sent' : 'received'} gifts yet
              </p>
              <p className="text-[11.5px] text-slate-500 mt-1">
                {recordTab === 'sent'
                  ? 'Send your first gift from the Gift Wall to see it recorded here.'
                  : 'Gifts you receive will appear here with sender and Charm details.'}
              </p>
            </div>
          ) : (
            activeList.map((rec) => {
              const isSent = recordTab === 'sent';
              const peerName = isSent
                ? (rec as SentGiftRecord).toName
                : (rec as ReceivedGiftRecord).fromName;
              const charmVal = isSent
                ? (rec as SentGiftRecord).charmsAwarded
                : (rec as ReceivedGiftRecord).charmsDelta || 0;
              return (
                <div
                  key={rec.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#272945] flex items-center justify-center text-2xl shrink-0">
                    {rec.giftIcon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-bold text-white truncate">
                      {rec.giftLabel}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {isSent ? `To ${peerName}` : `From ${peerName}`} ·{' '}
                      {new Date(rec.sentAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    {rec.costCoins ? (
                      <div className="inline-flex items-center gap-1 text-[11.5px] font-bold text-amber-300">
                        <IoisCoin3D variant="gold" size={12} />
                        {rec.costCoins}
                      </div>
                    ) : null}
                    {charmVal > 0 && (
                      <div className="text-[10px] font-semibold text-pink-300 mt-0.5">
                        +{charmVal} Charm
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
