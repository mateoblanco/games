import { UserModalTab } from "@/components/common/UserModal/UserModal"
import { atom } from "jotai"
import { GameType } from "./common"

export type UIAtom = {
    userModalOpen: boolean,
    userModalTab: UserModalTab,
    gameActive: GameType | null,
    isPublicGame: boolean,
    isPlaying: boolean,
    feedbackModalOpen: boolean,
    loginInfoModal: {
        open: boolean,
        alreadyOpened: boolean,
    },
}

export const uiAtom = atom<UIAtom>({
    userModalOpen: false,
    userModalTab: UserModalTab.PROFILE,
    gameActive: null,
    isPublicGame: false,
    isPlaying: false,
    feedbackModalOpen: false,
    loginInfoModal: {
        open: false,
        alreadyOpened: false,
    },
})
