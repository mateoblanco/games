import styles from './ProfileTab.module.scss';
import GoldMedalIcon from "@/assets/icons/gold_medal.svg";
import SilverMedalIcon from "@/assets/icons/silver_medal.svg";
import BronzeMedalIcon from "@/assets/icons/bronze_medal.svg";
import StarMedalIcon from "@/assets/icons/star_medal.svg";
// import StreakIcon from "@/assets/icons/streak.svg";
import { useUser } from '@/providers/UserProvider';
import { useLocale, useTranslations } from 'next-intl';
import classNames from 'classnames';

const ProfileTab = () => {

    const userData = useUser();
    const t = useTranslations('UserModal');
    const locale = useLocale();

    const joinedDate = new Date(userData.joinedDateISOString);
    const joinedDateFormatted = joinedDate.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' });

    return (
        <div className={styles.content}>
            <div className={styles.user_header}>

                <div className={styles.user_info}>
                    <p className={styles.user_name}>{userData.name}</p>
                    <p className={styles.user_email}>{userData.email}</p>
                    <p className={styles.user_joined}>{t('joined', { date: joinedDateFormatted })}</p>
                </div>
                {/* <div className={styles.user_streak}>
                    <StreakIcon width={16} />
                    {userData.streak}
                </div> */}
            </div>



            <div className={styles.insights_container}>
                <p className={styles.insights_title}>{t('stats_title')}</p>

                {/* <div className={styles.double_stats_container}> */}
                    {/* <div className={styles.stats_container}>
                        <PointsIcon width={18} />
                        <div className={styles.stats_value}>
                            {userData.xpAmount}
                            <p className={styles.stats_subtitle}>{t('total_xp')}</p>
                        </div>
                    </div> */}
                    {/* <div className={styles.stats_container}>
                        <UY className={styles.flag} width={24} />
                        <div className={styles.stats_value}>
                            {userData.ranking.country === 0 ? "-" : `#${userData.ranking.country}`}
                            <p className={styles.stats_subtitle}>{userData.countryName}</p>
                        </div>
                    </div>
                    <div className={styles.stats_container}>
                        <EarthIcon width={24} />
                        <div className={styles.stats_value}>
                            {userData.ranking.worldwide === 0 ? "-" : `#${userData.ranking.worldwide}`}
                            <p className={styles.stats_subtitle}>{t('worldwide')}</p>
                        </div>
                    </div>

                </div> */}

                <div className={styles.quadruple_stats_container}>

                    <div className={styles.stats_container}>
                        <StarMedalIcon width={24} height={30}/>
                        <div className={styles.stats_value}>
                            {userData.medals.star}
                            <p className={styles.stats_subtitle}>{t('medal_star')}</p>
                        </div>
                    </div>
                    <div className={styles.stats_container}>
                        <GoldMedalIcon width={24} height={30}/>
                        <div className={styles.stats_value}>
                            {userData.medals.gold}
                            <p className={styles.stats_subtitle}>{t('medal_gold')}</p>
                        </div>
                    </div>
                    <div className={styles.stats_container}>
                        <SilverMedalIcon width={24} height={30}/>
                        <div className={styles.stats_value}>
                            {userData.medals.silver}
                            <p className={styles.stats_subtitle}>{t('medal_silver')}</p>
                        </div>
                    </div>
                    <div className={styles.stats_container}>
                        <BronzeMedalIcon width={24} height={30}/>
                        <div className={styles.stats_value}>
                            {userData.medals.bronze}
                            <p className={styles.stats_subtitle}>{t('medal_bronze')}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.games_content}>

            <div className={classNames(styles.insights_game_container, styles.crossword)}>
                <p className={styles.insights_title}>{t('crossword_title')}</p>
                <div className={styles.double_stats_container}>
                    <div className={styles.insights_game_stats_container}>
                        <div className={styles.insights_game_stats_value}>
                            {userData.crosswordStats.daily}
                            <p className={styles.insights_game_stats_subtitle}>{t('daily_crosswords')}</p>
                        </div>
                    </div>
                    <div className={styles.insights_game_stats_container}>
                        <div className={styles.insights_game_stats_value}>
                            {userData.crosswordStats.themed}
                            <p className={styles.insights_game_stats_subtitle}>{t('themed_crosswords')}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className={classNames(styles.insights_game_container, styles.trivia)}>
                <p className={styles.insights_title}>{t('trivia_title')}</p>

                <div className={styles.double_stats_container}>
                    <div className={styles.insights_game_stats_container}>
                        <div className={styles.insights_game_stats_value}>
                            {userData.triviaStats.daily}
                            <p className={styles.insights_game_stats_subtitle}>{t('daily_trivias')}</p>
                        </div>
                    </div>
                    <div className={styles.insights_game_stats_container}>
                        <div className={styles.insights_game_stats_value}>
                            {userData.triviaStats.themed}
                            <p className={styles.insights_game_stats_subtitle}>{t('themed_trivias')}</p>
                        </div>
                    </div>

                    </div>
                </div>
                <div className={classNames(styles.insights_game_container, styles.mini_crossword)}>
                <p className={styles.insights_title}>{t('mini_crossword_title')}</p>

                <div className={styles.double_stats_container}>
                    <div className={styles.insights_game_stats_container}>
                        <div className={styles.insights_game_stats_value}>
                            {userData.miniCrosswordStats.daily}
                            <p className={styles.insights_game_stats_subtitle}>{t('daily_mini_crosswords')}</p>
                        </div>
                    </div>
                    

                    </div>
                </div>
            </div>
            </div>

            



    )
}

export default ProfileTab;
