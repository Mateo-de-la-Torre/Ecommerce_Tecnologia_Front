import { Slide, toast } from "react-toastify";

const defaultNotificationConfig = {
    position: "bottom-center",
    autoClose: 2500,
    hideProgressBar: true,
    closeOnClick: true,
    draggable: false,
    progress: undefined,
    transition: Slide,
}

const currentTheme = () =>
  document.documentElement.getAttribute("data-bs-theme") === "dark"
    ? "dark"
    : "light";

export const errorToast = (message, config) => {
  return toast.error(message, {
      ...defaultNotificationConfig,
      autoClose: 5000,
      theme: currentTheme(),
      toastId: message,
      ...config
  })
}

export const successToast = (message, config) => {
  return toast.success(message, {
      ...defaultNotificationConfig,
      theme: currentTheme(),
      ...config
  })
}