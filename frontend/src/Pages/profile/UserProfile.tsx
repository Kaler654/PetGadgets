//fixed

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import {
  selectUser,
  selectUserLoading,
  setUserLoggedOut,
  updateUserProfileThunk,
  deleteUserProfileThunk,
} from "../../store/userSlice";
import { useToast } from "../../components/toast/ToastProvider";

import "./UserProfile.css";

export default function UserProfile() {
  const user = useAppSelector(selectUser);
  const loading = useAppSelector(selectUserLoading);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    phone: "",
    address: "",
    first_name: "",
    last_name: "",
  });

  const fields = [
    { label: "Имя пользователя", name: "username" },
    { label: "Email", name: "email" },
    { label: "Телефон", name: "phone" },
    { label: "Адрес", name: "address" },
    { label: "Имя", name: "first_name" },
    { label: "Фамилия", name: "last_name" },
  ];

  // Заполняем форму при наличии пользователя
  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        first_name: user.first_name || "",
        last_name: user.last_name || "",
      });
    }
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    dispatch(setUserLoggedOut());
    showToast("Вы вышли из аккаунта", "success");
    navigate("/");
  };

  const handleDelete = () => {
    const token = localStorage.getItem("token");
    if (token) {
      dispatch(deleteUserProfileThunk(token))
        .unwrap()
        .then(() => {
          localStorage.removeItem("token");
          showToast("Аккаунт удалён", "success");
          navigate("/");
        })
        .catch(() => showToast("Ошибка при удалении аккаунта", "error"));
    }
  };

  const handleSave = () => {
    if (!formData.username || !formData.email) {
      showToast("Имя пользователя и Email обязательны!", "error");
      return;
    }
    const token = localStorage.getItem("token");
    if (token) {
      dispatch(updateUserProfileThunk({ token, data: formData }))
        .unwrap()
        .then(() => {
          setEditMode(false);
          showToast("Профиль успешно обновлён", "success");
        })
        .catch(() => showToast("Ошибка при сохранении профиля", "error"));
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        first_name: user.first_name || "",
        last_name: user.last_name || "",
      });
    }
    setEditMode(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (loading) return <p>Загрузка...</p>;
  if (!user) return <p>Пожалуйста, авторизуйтесь</p>;

  return (
    <div className="user-profile">
      <h1 className="user-profile__title">Личный кабинет</h1>

      {fields.map(({ label, name }) =>
        editMode ? (
          <div className="user-profile__field" key={name}>
            <label className="user-profile__label">{label}:</label>
            <input
              name={name}
              value={formData[name as keyof typeof formData]}
              onChange={handleChange}
              className="user-profile__input"
            />
          </div>
        ) : (
          <p className="user-profile__text" key={name}>
            <strong>{label}:</strong> {user[name as keyof typeof user]}
          </p>
        )
      )}

      <div className="user-profile__buttons">
        {editMode ? (
          <>
            <button className="user-profile__button" onClick={handleSave}>
              Сохранить
            </button>
            <button className="user-profile__button" onClick={handleCancel}>
              Отмена
            </button>
          </>
        ) : (
          <button className="user-profile__button" onClick={() => setEditMode(true)}>
            Редактировать
          </button>
        )}

        <button className="user-profile__button" onClick={handleLogout}>
          Выйти из профиля
        </button>

        <button
          className="user-profile__button user-profile__button--delete"
          onClick={handleDelete}
        >
          Удалить аккаунт
        </button>

        {user.is_superuser && (
          <button className="user-profile__button" onClick={() => navigate("/admin")}>
            Админ панель
          </button>
        )}

        <button className="user-profile__button" onClick={() => navigate("/orders")}>
          Мои заказы
        </button>
      </div>
    </div>
  );
}
