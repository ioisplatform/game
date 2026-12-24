import React from 'react';
import { EcosystemBootstrapResponse } from '../../services/ecosystemClient';
import { GamerProgressClient, LeaderboardEntryClient } from '../../types/playHub';
import { emitBalanceSync } from '../../utils/celebrationBus';
import { IoisShopAndBagModal } from './IoisShopAndBagModal';
import { VipCenterModal } from './VipCenterModal';
import { TitlesAndBadgesModal } from './TitlesAndBadgesModal';
import { FamilyHubModal } from './FamilyHubModal';
import { ChurchAndHomeModal } from './ChurchAndHomeModal';
import { GiftWallAndSendDrawer } from './GiftWallAndSendDrawer';
import { CoinsMarketModal } from './CoinsMarketModal';

export type EcosystemModalKind =
  | null
  | 'shop'
  | 'bag'
  | 'vip'
  | 'titles'
  | 'badges'
  | 'family'
  | 'church'
  | 'my_home'
  | 'gift_wall'
  | 'gift_send'
  | 'coins_market';

interface EcosystemModalsHostProps {
  activeModal: EcosystemModalKind;
  onClose: () => void;
  userId: string;
  playerStats: GamerProgressClient | null;
  leaderboard: LeaderboardEntryClient[];
  ecoBootstrap: EcosystemBootstrapResponse | null;
  onUpdateEcoBootstrap: React.Dispatch<React.SetStateAction<EcosystemBootstrapResponse | null>>;
  onStatsUpdated: (next: GamerProgressClient) => void;
  targetUserId?: string;
  targetName?: string;
  roomId?: string;
  onNotice?: (msg: string) => void;
  onSwitchModal?: (next: EcosystemModalKind) => void;
}

export const EcosystemModalsHost: React.FC<EcosystemModalsHostProps> = ({
  activeModal,
  onClose,
  userId,
  playerStats,
  leaderboard,
  ecoBootstrap,
  onUpdateEcoBootstrap,
  onStatsUpdated,
  targetUserId,
  targetName,
  roomId,
  onNotice,
  onSwitchModal,
}) => {
  if (!activeModal || !userId) return null;

  const families = ecoBootstrap?.families || [];
  const familyMissions = ecoBootstrap?.familyMissions || [];
  const proposals = ecoBootstrap?.proposals || [];
  const weddings = ecoBootstrap?.weddings || [];
  const badgeRankings = ecoBootstrap?.badgeRankings || [];
  const guardRankings = ecoBootstrap?.guardRankings || [];

  const handleEcoStatsUpdated = (next: GamerProgressClient) => {
    const prevCoins = Number(playerStats?.coins ?? next.coins ?? 0);
    const nextCoins = Number(next.coins ?? prevCoins);
    const delta = nextCoins - prevCoins;
    emitBalanceSync({
      userId,
      coins: nextCoins,
      delta: delta !== 0 ? delta : undefined,
      xp: next.xp,
      level: next.level,
      charms: next.charms,
      tokens: next.tokens,
      sourceLabel: activeModal || 'ecosystem',
      progress: next,
    });
    onStatsUpdated(next);
  };

  return (
    <>
      {(activeModal === 'shop' || activeModal === 'bag') && (
        <IoisShopAndBagModal
          open
          onClose={onClose}
          userId={userId}
          playerStats={playerStats}
          onStatsUpdated={handleEcoStatsUpdated}
          initialTab={activeModal === 'bag' ? 'bag' : 'decorations'}
        />
      )}

      {activeModal === 'vip' && (
        <VipCenterModal
          open
          onClose={onClose}
          userId={userId}
          playerStats={playerStats}
          leaderboard={leaderboard}
          onStatsUpdated={handleEcoStatsUpdated}
        />
      )}

      {(activeModal === 'titles' || activeModal === 'badges') && (
        <TitlesAndBadgesModal
          open
          onClose={onClose}
          initialView={activeModal === 'badges' ? 'badges' : 'titles'}
          userId={userId}
          playerStats={playerStats}
          leaderboard={leaderboard}
          badgeRankings={badgeRankings}
          guardRankings={guardRankings}
          onStatsUpdated={handleEcoStatsUpdated}
          onGuardRankingsUpdated={(nextGuards) =>
            onUpdateEcoBootstrap((prev) =>
              prev ? { ...prev, guardRankings: nextGuards } : prev
            )
          }
        />
      )}

      {activeModal === 'family' && (
        <FamilyHubModal
          open
          onClose={onClose}
          userId={userId}
          playerStats={playerStats}
          families={families}
          familyMissions={familyMissions}
          onStatsUpdated={handleEcoStatsUpdated}
          onFamiliesUpdated={(nextFamilies) =>
            onUpdateEcoBootstrap((prev) =>
              prev ? { ...prev, families: nextFamilies } : prev
            )
          }
          onFamilyMissionsUpdated={(nextMissions) =>
            onUpdateEcoBootstrap((prev) =>
              prev ? { ...prev, familyMissions: nextMissions } : prev
            )
          }
        />
      )}

      {(activeModal === 'church' || activeModal === 'my_home') && (
        <ChurchAndHomeModal
          open
          onClose={onClose}
          initialTab={activeModal === 'my_home' ? 'my_home' : 'propose'}
          userId={userId}
          playerStats={playerStats}
          leaderboard={leaderboard}
          proposals={proposals}
          weddings={weddings}
          onStatsUpdated={handleEcoStatsUpdated}
          onProposalsUpdated={(nextProposals) =>
            onUpdateEcoBootstrap((prev) =>
              prev ? { ...prev, proposals: nextProposals } : prev
            )
          }
          onWeddingsUpdated={(nextWeddings) =>
            onUpdateEcoBootstrap((prev) =>
              prev ? { ...prev, weddings: nextWeddings } : prev
            )
          }
        />
      )}

      {(activeModal === 'gift_wall' || activeModal === 'gift_send') && (
        <GiftWallAndSendDrawer
          open
          onClose={onClose}
          initialMode={activeModal === 'gift_send' ? 'send' : 'wall'}
          userId={userId}
          targetUserId={targetUserId || userId}
          targetName={targetName || playerStats?.fullName || 'IOIS Player'}
          roomId={roomId}
          playerStats={playerStats}
          onStatsUpdated={handleEcoStatsUpdated}
          onGiftSentSuccess={onNotice}
        />
      )}

      {activeModal === 'coins_market' && (
        <CoinsMarketModal
          open
          onClose={onClose}
          userId={userId}
          playerStats={playerStats}
          onStatsUpdated={handleEcoStatsUpdated}
          onOpenShop={onSwitchModal ? () => onSwitchModal('shop') : undefined}
          onOpenVip={onSwitchModal ? () => onSwitchModal('vip') : undefined}
          onOpenFamily={onSwitchModal ? () => onSwitchModal('family') : undefined}
          onOpenGiftWall={onSwitchModal ? () => onSwitchModal('gift_wall') : undefined}
        />
      )}
    </>
  );
};
