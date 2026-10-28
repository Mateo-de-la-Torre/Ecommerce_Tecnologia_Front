import { Bounce, toast } from "react-toastify";

const defaultNotificationConfig = {
    position: "top-right",
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: false,
    draggable: true,
    progress: undefined,
    transition: Bounce,
}

const currentTheme = () =>
  document.documentElement.getAttribute("data-bs-theme") === "dark"
    ? "dark"
    : "light";

export const errorToast = (message, config) => {
  return toast.error(message, {
      ...defaultNotificationConfig,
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