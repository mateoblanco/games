import { UserModalTab } from "@/components/common/UserModal/UserModal"
import { atom } from "jotai"

export type UIAtom = {
    userModalOpen: boolean,
    userModalTab: UserModalTab,
}

export const uiAtom = atom<UIAtom>({
    userModalOpen: false,
    userModalTab: UserModalTab.PROFILE,
})
