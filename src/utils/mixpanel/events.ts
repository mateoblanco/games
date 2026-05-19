import { GameType } from "@prisma/client"
import { GameMode, PowerUpType } from "@/store/atoms/common"
import { Difficulty } from "@/server/logic/types"

export type MixpanelDevice = "Mobile" | "Tablet" | "Desktop"

export type AccessEventPage =
    | "Home"
    | "CrosswordHome"
    | "TriviaHome"
    | "MiniCrosswordHome"
    | "PublicTriviaHome"
    | "PublicCrosswordHome"
    | "Landing"
    | "TriviaTopicLanding"
    | "CrosswordTopicLanding"

type LoginEvent = {
    eventName: "Login",
}

type SignupEvent = {
    eventName: "Signup",
}

type TryFirstEvent = {
    eventName: "TryFirst",
}

type LogoutEvent = {
    eventName: "Logout",
}

type AccessEvent = {
    eventName: "AccessEvent",
    page: AccessEventPage,
    isGuest: boolean,
    device?: MixpanelDevice,
}

export type PageViewEventData = {
    eventName: "PageView",
    pathname: string,
    locale: string,
    isGuest: boolean,
    device: MixpanelDevice,
}

type ClickNavEvent = {
    eventName: "ClickNav",
    isGuest: boolean,
}

type ClickAvatarEvent = {
    eventName: "ClickAvatar",
}

type ClickProfile = {
    eventName: "ClickProfile",
}

type ClickGiveFeedback = {
    eventName: "ClickGiveFeedback",
}

type ClickLanguage = {
    eventName: "ClickLanguage",
    language: string,
}


type ClickHomeCardEvent = {
    eventName: "ClickHomeCard",
    gameType: GameType,
    isGuest: boolean,
}



type ClickSwitchGameModeEvent = {
    eventName: "ClickSwitchGameMode",
    gameType: GameType,
    mode: GameMode,
    isGuest: boolean,
}

type FocusPromptEvent = {
    eventName: "FocusPrompt",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed"
}

type ChangePromptEvent = {
    eventName: "ChangePrompt",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed",
}

type RandomTopicButtonEvent = {
    eventName: "RandomTopicButton",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed",
}

type ChangeDifficultyEvent = {
    eventName: "ChangeDifficulty",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed",
    difficulty: Difficulty,
}

type ChangeGameLanguageEvent = {
    eventName: "ChangeGameLanguage",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed",
    language: string,
}

type ClickCreateGameEvent = {
    eventName: "ClickCreateGame",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed",
    topic: string,
    difficulty: Difficulty,
    language: string,
}

type ClickDailyGameEvent = {
    eventName: "ClickDailyGame",
    gameType: GameType,
    isGuest: boolean,
    mode: "daily",
}

type ChangeGameConfigEvent = {
    eventName: "ChangeGameConfig",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
    config: "Timer" | "CheckMode" | "Countdown" | PowerUpType,
    value: number | boolean | string,
}

type ClickTryAnotherTopicEvent = {
    eventName: "ClickTryAnotherTopic",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}
type ClickPlayYourOwnThemeEvent = {
    eventName: "ClickPlayYourOwnTheme",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickPlayAnotherGameEvent = {
    eventName: "ClickPlayAnotherGame",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}



type ClickWordOnGridEvent = {
    eventName: "ClickWordOnGrid",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickClueEvent = {
    eventName: "ClickClue",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickOnPowerUpEvent = {
    eventName: "ClickOnPowerUp",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
    powerUp: "Letter" | "Word" | "Bomb" | "Repeat" | "Skip",
}

type KeyDownOnGridEvent = {
    eventName: "KeyDownOnGrid",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickCheckAnswersEvent = {
    eventName: "ClickCheckAnswers",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickClearGridEvent = {
    eventName: "ClickClearGrid",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickGiveFeedbackEvent = {
    eventName: "ClickGiveFeedback",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type ClickGiveUpEvent = {
    eventName: "ClickGiveUp",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
    resultAnswers: string,
    resultTime?: number,
    resultPowerUps: number,
    resultMedal: "star" | "gold" | "silver" | "bronze" | null,
}

type ClickQuitGameEvent = {
    eventName: "ClickQuitGame",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}

type FinishGameEvent = {
    eventName: "FinishGame",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
    resultAnswers: string,
    resultTime?: number,
    resultPowerUps: number,
    resultMedal: "star" | "gold" | "silver" | "bronze" | null,
}


type ClickAnswerOptionEvent = {
    eventName: "ClickAnswerOption",
    gameType: GameType,
    isGuest: boolean,
    mode: GameMode,
}


type ClickOnBoardingGameEvent = {
    eventName: "ClickOnBoardingGame",
    gameType: GameType,
    isGuest: boolean,
    topic: string,
}

type ClickLoginFromOnBoardingGamesEvent = {
    eventName: "ClickLoginFromOnBoardingGames",
    gameType: GameType,
    isGuest: boolean,
}

type CopyGameLinkEvent = {
    eventName: "CopyGameLink",
    gameType: GameType,
    isGuest: boolean,
}

type ClickPlayPublicGameEvent = {
    eventName: "ClickPlayPublicGame",
    gameType: GameType,
    isGuest: boolean,
}


type ClickCreateGameTopicEvent = {
    eventName: "ClickCreateGameTopic",
    gameType: GameType,
    isGuest: boolean,
    mode: "themed",
    topic: string,
    difficulty: Difficulty,
    language: string,
}

type GuestThemedTrialShownEvent = {
    eventName: "GuestThemedTrialShown",
    gameType: GameType,
    surface: "home" | "topic_landing",
}

type GuestThemedTrialStartedEvent = {
    eventName: "GuestThemedTrialStarted",
    gameType: GameType,
    topic: string,
    difficulty: Difficulty,
    language: string,
}

type GuestThemedTrialExhaustedEvent = {
    eventName: "GuestThemedTrialExhausted",
    gameType: GameType,
    surface: "home" | "topic_landing",
}

type SignupFromGuestThemedTrialEvent = {
    eventName: "SignupFromGuestThemedTrial",
    gameType: GameType,
    surface: "home" | "topic_landing",
}

/*
header login y signup
hero start
crossword play
trivia play
mini play
cta play
*/

type ClickLandingLoginEvent = {
    eventName: "ClickLandingLogin",
}

type ClickLandingSignupEvent = {
    eventName: "ClickLandingSignup",
}

type ClickLandingHeroStartPlayingEvent = {
    eventName: "ClickLandingHeroStartPlaying",
}

type ClickLandingCrosswordPlayEvent = {
    eventName: "ClickLandingCrosswordPlay",
}

type ClickLandingTriviaPlayEvent = {
    eventName: "ClickLandingTriviaPlay",
}

type ClickLandingMiniPlayEvent = {
    eventName: "ClickLandingMiniPlay",
}
type ClickLandingCtaPlayEvent = {
    eventName: "ClickLandingCtaPlay",
}




export type CommonEventData = LoginEvent | SignupEvent | TryFirstEvent | LogoutEvent | AccessEvent | ClickNavEvent | ClickAvatarEvent | ClickProfile | ClickGiveFeedback | ClickLanguage;
export type HomeEventData = ClickHomeCardEvent
export type CommonGamesEventData = ClickSwitchGameModeEvent | FocusPromptEvent | ChangePromptEvent | ChangeDifficultyEvent
    | ChangeGameLanguageEvent | ClickCreateGameEvent | ClickDailyGameEvent | ChangeGameConfigEvent | ClickQuitGameEvent | ClickTryAnotherTopicEvent
    | ClickPlayAnotherGameEvent | FinishGameEvent | ClickPlayYourOwnThemeEvent | ClickOnBoardingGameEvent | ClickLoginFromOnBoardingGamesEvent | CopyGameLinkEvent | ClickPlayPublicGameEvent | RandomTopicButtonEvent | ClickCreateGameTopicEvent
    | GuestThemedTrialShownEvent | GuestThemedTrialStartedEvent | GuestThemedTrialExhaustedEvent | SignupFromGuestThemedTrialEvent
export type CrosswordEventData = ClickWordOnGridEvent | ClickClueEvent | ClickOnPowerUpEvent | KeyDownOnGridEvent | ClickCheckAnswersEvent | ClickClearGridEvent | ClickGiveFeedbackEvent | ClickGiveUpEvent;
export type TriviaEventData = ClickAnswerOptionEvent;

export type LandingEventData = ClickLandingLoginEvent | ClickLandingSignupEvent | ClickLandingHeroStartPlayingEvent | ClickLandingCrosswordPlayEvent | ClickLandingTriviaPlayEvent | ClickLandingMiniPlayEvent | ClickLandingCtaPlayEvent;


export type EventData = CommonEventData | HomeEventData | CrosswordEventData | TriviaEventData | CommonGamesEventData | LandingEventData;
export type MixpanelEventData = EventData | PageViewEventData;
