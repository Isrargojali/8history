import { HiOutlineClipboardCheck, HiOutlineOfficeBuilding, HiOutlineUsers,
  HiOutlineCollection, HiOutlineSpeakerphone, HiOutlineMail } from "react-icons/hi";

const sections = [
  { path: "moderation", title: "Reviews", detail: "Review submitted articles", icon: HiOutlineClipboardCheck },
  { path: "organizations", title: "Organizations", detail: "Verify publishers", icon: HiOutlineOfficeBuilding },
  { path: "users", title: "Users", detail: "Manage roles and access", icon: HiOutlineUsers },
  { path: "plans", title: "Plans", detail: "Set publishing limits", icon: HiOutlineCollection },
  { path: "advertising", title: "Advertising", detail: "Manage sponsored posts", icon: HiOutlineSpeakerphone },
  { path: "contact", title: "Inbox", detail: "Read messages and corrections", icon: HiOutlineMail },
];

export function adminSections(user) {
  return user?.isAdmin || user?.role === "admin" ? sections : sections.filter(item => item.path === "moderation");
}
